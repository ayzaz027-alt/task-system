const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const emailService = require('../services/emailService');

const router = express.Router();

// Get all boards for current user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT b.*, u.username as owner_username
      FROM boards b
      LEFT JOIN users u ON b.owner_id = u.id
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.owner_id = $1 OR bm.user_id = $1
      ORDER BY b.updated_at DESC
    `, [req.user.id]);

    res.json({ boards: result.rows });
  } catch (error) {
    console.error('Get boards error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single board with lists and cards
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const boardId = req.params.id;

    // Check access
    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [boardId, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const board = accessCheck.rows[0];

    // Get lists
    const listsResult = await pool.query(`
      SELECT * FROM lists
      WHERE board_id = $1 AND is_archived = false
      ORDER BY position
    `, [boardId]);

    // Get cards for all lists
    const cardsResult = await pool.query(`
      SELECT c.*, 
        array_agg(DISTINCT jsonb_build_object('id', cm.user_id, 'username', u.username, 'avatar_url', u.avatar_url)) FILTER (WHERE cm.user_id IS NOT NULL) as members,
        array_agg(DISTINCT jsonb_build_object('id', l.id, 'name', l.name, 'color', l.color)) FILTER (WHERE l.id IS NOT NULL) as labels
      FROM cards c
      LEFT JOIN card_members cm ON c.id = cm.card_id
      LEFT JOIN users u ON cm.user_id = u.id
      LEFT JOIN card_labels cl ON c.id = cl.card_id
      LEFT JOIN labels l ON cl.label_id = l.id
      WHERE c.list_id = ANY($1) AND c.is_archived = false
      GROUP BY c.id
      ORDER BY c.position
    `, [listsResult.rows.map(l => l.id)]);

    // Organize cards by list
    const lists = listsResult.rows.map(list => ({
      ...list,
      cards: cardsResult.rows.filter(card => card.list_id === list.id)
    }));

    // Get board members
    const membersResult = await pool.query(`
      SELECT u.id, u.username, u.email, u.full_name, u.avatar_url, bm.role
      FROM board_members bm
      JOIN users u ON bm.user_id = u.id
      WHERE bm.board_id = $1
    `, [boardId]);

    res.json({
      board: {
        ...board,
        lists,
        members: membersResult.rows
      }
    });
  } catch (error) {
    console.error('Get board error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create board
router.post('/', [authMiddleware, [
  body('title').trim().notEmpty().withMessage('Title is required')
]], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, background_color, background_image } = req.body;

    const result = await pool.query(`
      INSERT INTO boards (title, description, background_color, background_image, owner_id)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [title, description, background_color || '#0079bf', background_image, req.user.id]);

    const board = result.rows[0];

    // Log activity
    await pool.query(`
      INSERT INTO activities (board_id, user_id, action, entity_type, entity_id, description)
      VALUES ($1, $2, 'created', 'board', $3, $4)
    `, [board.id, req.user.id, board.id, `Created board "${title}"`]);

    res.status(201).json({ board });
  } catch (error) {
    console.error('Create board error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update board
router.put('/:id', [authMiddleware, [
  body('title').optional().trim().notEmpty()
]], async (req, res) => {
  try {
    const boardId = req.params.id;
    const { title, description, background_color, background_image } = req.body;

    // Check ownership
    const ownerCheck = await pool.query(
      'SELECT * FROM boards WHERE id = $1 AND owner_id = $2',
      [boardId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only board owner can update board' });
    }

    const result = await pool.query(`
      UPDATE boards
      SET title = COALESCE($1, title),
          description = COALESCE($2, description),
          background_color = COALESCE($3, background_color),
          background_image = COALESCE($4, background_image)
      WHERE id = $5
      RETURNING *
    `, [title, description, background_color, background_image, boardId]);

    const io = req.app.get('io');
    io.to(`board-${boardId}`).emit('board-updated', result.rows[0]);

    res.json({ board: result.rows[0] });
  } catch (error) {
    console.error('Update board error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete board
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const boardId = req.params.id;

    // Check ownership
    const ownerCheck = await pool.query(
      'SELECT * FROM boards WHERE id = $1 AND owner_id = $2',
      [boardId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only board owner can delete board' });
    }

    await pool.query('DELETE FROM boards WHERE id = $1', [boardId]);

    const io = req.app.get('io');
    io.to(`board-${boardId}`).emit('board-deleted', { boardId });

    res.json({ message: 'Board deleted successfully' });
  } catch (error) {
    console.error('Delete board error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add member to board
router.post('/:id/members', authMiddleware, async (req, res) => {
  try {
    const boardId = req.params.id;
    const { email, role } = req.body;

    // Check if requester is owner
    const ownerCheck = await pool.query(
      'SELECT * FROM boards WHERE id = $1 AND owner_id = $2',
      [boardId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only board owner can add members' });
    }

    // Find user by email
    const userResult = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Add to board
    await pool.query(`
      INSERT INTO board_members (board_id, user_id, role)
      VALUES ($1, $2, $3)
      ON CONFLICT (board_id, user_id) DO UPDATE SET role = $3
    `, [boardId, user.id, role || 'member']);

    // Get board info
    const boardResult = await pool.query('SELECT title FROM boards WHERE id = $1', [boardId]);
    const inviterResult = await pool.query('SELECT full_name FROM users WHERE id = $1', [req.user.id]);

    // Send invitation email
    await emailService.sendBoardInvitation(
      email,
      user.username,
      inviterResult.rows[0].full_name,
      boardResult.rows[0].title
    );

    const io = req.app.get('io');
    io.to(`board-${boardId}`).emit('member-added', {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      avatar_url: user.avatar_url,
      role: role || 'member'
    });

    res.status(201).json({
      message: 'Member added successfully',
      member: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: role || 'member'
      }
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove member from board
router.delete('/:id/members/:userId', authMiddleware, async (req, res) => {
  try {
    const { id: boardId, userId } = req.params;

    // Check if requester is owner
    const ownerCheck = await pool.query(
      'SELECT * FROM boards WHERE id = $1 AND owner_id = $2',
      [boardId, req.user.id]
    );

    if (ownerCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Only board owner can remove members' });
    }

    await pool.query(
      'DELETE FROM board_members WHERE board_id = $1 AND user_id = $2',
      [boardId, userId]
    );

    const io = req.app.get('io');
    io.to(`board-${boardId}`).emit('member-removed', { userId });

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
