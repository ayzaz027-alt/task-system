const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const emailService = require('../services/emailService');

const router = express.Router();

// Create card
router.post('/', [authMiddleware, [
  body('list_id').isInt().withMessage('List ID is required'),
  body('title').trim().notEmpty().withMessage('Title is required')
]], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { list_id, title, description, due_date } = req.body;

    // Get list and board info
    const listResult = await pool.query(`
      SELECT l.*, b.id as board_id FROM lists l
      JOIN boards b ON l.board_id = b.id
      WHERE l.id = $1
    `, [list_id]);

    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: 'List not found' });
    }

    const list = listResult.rows[0];

    // Check board access
    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [list.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get max position
    const posResult = await pool.query(
      'SELECT COALESCE(MAX(position), -1) + 1 as next_position FROM cards WHERE list_id = $1',
      [list_id]
    );

    const position = posResult.rows[0].next_position;

    const result = await pool.query(`
      INSERT INTO cards (list_id, title, description, position, due_date, created_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [list_id, title, description, position, due_date, req.user.id]);

    const card = result.rows[0];

    // Log activity
    await pool.query(`
      INSERT INTO activities (board_id, card_id, user_id, action, entity_type, entity_id, description)
      VALUES ($1, $2, $3, 'created', 'card', $4, $5)
    `, [list.board_id, card.id, req.user.id, card.id, `Created card "${title}"`]);

    const io = req.app.get('io');
    io.to(`board-${list.board_id}`).emit('card-created', { ...card, members: [], labels: [] });

    res.status(201).json({ card: { ...card, members: [], labels: [] } });
  } catch (error) {
    console.error('Create card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single card with details
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const cardId = req.params.id;

    const result = await pool.query(`
      SELECT c.*, l.board_id,
        array_agg(DISTINCT jsonb_build_object('id', cm.user_id, 'username', u.username, 'email', u.email, 'avatar_url', u.avatar_url)) FILTER (WHERE cm.user_id IS NOT NULL) as members,
        array_agg(DISTINCT jsonb_build_object('id', lb.id, 'name', lb.name, 'color', lb.color)) FILTER (WHERE lb.id IS NOT NULL) as labels
      FROM cards c
      JOIN lists l ON c.list_id = l.id
      LEFT JOIN card_members cm ON c.id = cm.card_id
      LEFT JOIN users u ON cm.user_id = u.id
      LEFT JOIN card_labels cl ON c.id = cl.card_id
      LEFT JOIN labels lb ON cl.label_id = lb.id
      WHERE c.id = $1
      GROUP BY c.id, l.board_id
    `, [cardId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const card = result.rows[0];

    // Check board access
    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [card.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get comments
    const commentsResult = await pool.query(`
      SELECT cm.*, u.username, u.avatar_url, u.full_name
      FROM comments cm
      JOIN users u ON cm.user_id = u.id
      WHERE cm.card_id = $1
      ORDER BY cm.created_at DESC
    `, [cardId]);

    // Get attachments
    const attachmentsResult = await pool.query(`
      SELECT a.*, u.username as uploaded_by_username
      FROM attachments a
      LEFT JOIN users u ON a.uploaded_by = u.id
      WHERE a.card_id = $1
      ORDER BY a.created_at DESC
    `, [cardId]);

    res.json({
      card: {
        ...card,
        comments: commentsResult.rows,
        attachments: attachmentsResult.rows
      }
    });
  } catch (error) {
    console.error('Get card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update card
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const cardId = req.params.id;
    const { title, description, list_id, position, due_date, is_completed, cover_color, cover_image } = req.body;

    // Get card and board info
    const cardResult = await pool.query(`
      SELECT c.*, l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const card = cardResult.rows[0];

    // Check board access
    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [card.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await pool.query(`
      UPDATE cards
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          list_id = COALESCE($3, list_id),
          position = COALESCE($4, position),
          due_date = COALESCE($5, due_date),
          is_completed = COALESCE($6, is_completed),
          cover_color = COALESCE($7, cover_color),
          cover_image = COALESCE($8, cover_image)
      WHERE id = $9
      RETURNING *
    `, [title, description, list_id, position, due_date, is_completed, cover_color, cover_image, cardId]);

    const updatedCard = result.rows[0];

    // Get members and labels
    const detailsResult = await pool.query(`
      SELECT 
        array_agg(DISTINCT jsonb_build_object('id', cm.user_id, 'username', u.username, 'avatar_url', u.avatar_url)) FILTER (WHERE cm.user_id IS NOT NULL) as members,
        array_agg(DISTINCT jsonb_build_object('id', lb.id, 'name', lb.name, 'color', lb.color)) FILTER (WHERE lb.id IS NOT NULL) as labels
      FROM cards c
      LEFT JOIN card_members cm ON c.id = cm.card_id
      LEFT JOIN users u ON cm.user_id = u.id
      LEFT JOIN card_labels cl ON c.id = cl.card_id
      LEFT JOIN labels lb ON cl.label_id = lb.id
      WHERE c.id = $1
      GROUP BY c.id
    `, [cardId]);

    const cardWithDetails = {
      ...updatedCard,
      members: detailsResult.rows[0]?.members || [],
      labels: detailsResult.rows[0]?.labels || []
    };

    const io = req.app.get('io');
    io.to(`board-${card.board_id}`).emit('card-updated', cardWithDetails);

    res.json({ card: cardWithDetails });
  } catch (error) {
    console.error('Update card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete card
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const cardId = req.params.id;

    const cardResult = await pool.query(`
      SELECT c.*, l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const card = cardResult.rows[0];

    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [card.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await pool.query('DELETE FROM cards WHERE id = $1', [cardId]);

    const io = req.app.get('io');
    io.to(`board-${card.board_id}`).emit('card-deleted', { cardId });

    res.json({ message: 'Card deleted successfully' });
  } catch (error) {
    console.error('Delete card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add member to card
router.post('/:id/members', authMiddleware, async (req, res) => {
  try {
    const cardId = req.params.id;
    const { user_id } = req.body;

    // Get card and board info
    const cardResult = await pool.query(`
      SELECT c.*, l.board_id, b.title as board_title FROM cards c
      JOIN lists l ON c.list_id = l.id
      JOIN boards b ON l.board_id = b.id
      WHERE c.id = $1
    `, [cardId]);

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const card = cardResult.rows[0];

    // Add member
    await pool.query(`
      INSERT INTO card_members (card_id, user_id)
      VALUES ($1, $2)
      ON CONFLICT (card_id, user_id) DO NOTHING
    `, [cardId, user_id]);

    // Get user info
    const userResult = await pool.query(
      'SELECT id, username, email, avatar_url FROM users WHERE id = $1',
      [user_id]
    );

    const user = userResult.rows[0];

    // Send notification email
    await emailService.sendCardAssignmentEmail(
      user.email,
      user.username,
      card.title,
      card.board_title
    );

    // Create notification
    await pool.query(`
      INSERT INTO notifications (user_id, card_id, board_id, type, message)
      VALUES ($1, $2, $3, 'assignment', $4)
    `, [user_id, cardId, card.board_id, `You were assigned to "${card.title}"`]);

    const io = req.app.get('io');
    io.to(`board-${card.board_id}`).emit('card-member-added', {
      cardId,
      member: user
    });

    res.status(201).json({ message: 'Member added to card', member: user });
  } catch (error) {
    console.error('Add card member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove member from card
router.delete('/:id/members/:userId', authMiddleware, async (req, res) => {
  try {
    const { id: cardId, userId } = req.params;

    const cardResult = await pool.query(`
      SELECT l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    await pool.query(
      'DELETE FROM card_members WHERE card_id = $1 AND user_id = $2',
      [cardId, userId]
    );

    const io = req.app.get('io');
    io.to(`board-${cardResult.rows[0].board_id}`).emit('card-member-removed', {
      cardId,
      userId
    });

    res.json({ message: 'Member removed from card' });
  } catch (error) {
    console.error('Remove card member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add comment
router.post('/:id/comments', [authMiddleware, [
  body('content').trim().notEmpty().withMessage('Comment content is required')
]], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const cardId = req.params.id;
    const { content } = req.body;

    // Get card info
    const cardResult = await pool.query(`
      SELECT c.title, c.id, l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const card = cardResult.rows[0];

    const result = await pool.query(`
      INSERT INTO comments (card_id, user_id, content)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [cardId, req.user.id, content]);

    const comment = result.rows[0];

    // Get commenter info
    const userResult = await pool.query(
      'SELECT username, avatar_url, full_name FROM users WHERE id = $1',
      [req.user.id]
    );

    const commentWithUser = {
      ...comment,
      username: userResult.rows[0].username,
      avatar_url: userResult.rows[0].avatar_url,
      full_name: userResult.rows[0].full_name
    };

    // Get card members to notify
    const membersResult = await pool.query(`
      SELECT u.id, u.email, u.username FROM card_members cm
      JOIN users u ON cm.user_id = u.id
      WHERE cm.card_id = $1 AND u.id != $2
    `, [cardId, req.user.id]);

    // Send email notifications to card members
    for (const member of membersResult.rows) {
      await emailService.sendCommentNotification(
        member.email,
        member.username,
        userResult.rows[0].full_name,
        card.title,
        content
      );

      // Create in-app notification
      await pool.query(`
        INSERT INTO notifications (user_id, card_id, board_id, type, message)
        VALUES ($1, $2, $3, 'comment', $4)
      `, [member.id, cardId, card.board_id, `${userResult.rows[0].full_name} commented on "${card.title}"`]);
    }

    const io = req.app.get('io');
    io.to(`board-${card.board_id}`).emit('comment-added', {
      cardId,
      comment: commentWithUser
    });

    res.status(201).json({ comment: commentWithUser });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete comment
router.delete('/:cardId/comments/:commentId', authMiddleware, async (req, res) => {
  try {
    const { cardId, commentId } = req.params;

    // Check if user owns the comment
    const commentResult = await pool.query(
      'SELECT * FROM comments WHERE id = $1 AND user_id = $2',
      [commentId, req.user.id]
    );

    if (commentResult.rows.length === 0) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    await pool.query('DELETE FROM comments WHERE id = $1', [commentId]);

    const cardResult = await pool.query(`
      SELECT l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    const io = req.app.get('io');
    io.to(`board-${cardResult.rows[0].board_id}`).emit('comment-deleted', {
      cardId,
      commentId
    });

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('Delete comment error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add label to card
router.post('/:id/labels', authMiddleware, async (req, res) => {
  try {
    const cardId = req.params.id;
    const { label_id } = req.body;

    await pool.query(`
      INSERT INTO card_labels (card_id, label_id)
      VALUES ($1, $2)
      ON CONFLICT (card_id, label_id) DO NOTHING
    `, [cardId, label_id]);

    const labelResult = await pool.query(
      'SELECT * FROM labels WHERE id = $1',
      [label_id]
    );

    const cardResult = await pool.query(`
      SELECT l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    const io = req.app.get('io');
    io.to(`board-${cardResult.rows[0].board_id}`).emit('card-label-added', {
      cardId,
      label: labelResult.rows[0]
    });

    res.status(201).json({ message: 'Label added to card', label: labelResult.rows[0] });
  } catch (error) {
    console.error('Add label error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove label from card
router.delete('/:id/labels/:labelId', authMiddleware, async (req, res) => {
  try {
    const { id: cardId, labelId } = req.params;

    await pool.query(
      'DELETE FROM card_labels WHERE card_id = $1 AND label_id = $2',
      [cardId, labelId]
    );

    const cardResult = await pool.query(`
      SELECT l.board_id FROM cards c
      JOIN lists l ON c.list_id = l.id
      WHERE c.id = $1
    `, [cardId]);

    const io = req.app.get('io');
    io.to(`board-${cardResult.rows[0].board_id}`).emit('card-label-removed', {
      cardId,
      labelId
    });

    res.json({ message: 'Label removed from card' });
  } catch (error) {
    console.error('Remove label error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
