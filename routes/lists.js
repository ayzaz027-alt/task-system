const express = require('express');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// Create list
router.post('/', [authMiddleware, [
  body('board_id').isInt().withMessage('Board ID is required'),
  body('title').trim().notEmpty().withMessage('Title is required')
]], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { board_id, title } = req.body;

    // Check board access
    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get max position
    const posResult = await pool.query(
      'SELECT COALESCE(MAX(position), -1) + 1 as next_position FROM lists WHERE board_id = $1',
      [board_id]
    );

    const position = posResult.rows[0].next_position;

    const result = await pool.query(`
      INSERT INTO lists (board_id, title, position)
      VALUES ($1, $2, $3)
      RETURNING *
    `, [board_id, title, position]);

    const list = result.rows[0];

    // Log activity
    await pool.query(`
      INSERT INTO activities (board_id, user_id, action, entity_type, entity_id, description)
      VALUES ($1, $2, 'created', 'list', $3, $4)
    `, [board_id, req.user.id, list.id, `Created list "${title}"`]);

    const io = req.app.get('io');
    io.to(`board-${board_id}`).emit('list-created', list);

    res.status(201).json({ list });
  } catch (error) {
    console.error('Create list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update list
router.put('/:id', [authMiddleware, [
  body('title').optional().trim().notEmpty()
]], async (req, res) => {
  try {
    const listId = req.params.id;
    const { title, position } = req.body;

    // Get list and check access
    const listResult = await pool.query('SELECT * FROM lists WHERE id = $1', [listId]);
    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: 'List not found' });
    }

    const list = listResult.rows[0];

    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [list.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await pool.query(`
      UPDATE lists
      SET title = COALESCE($1, title),
          position = COALESCE($2, position)
      WHERE id = $3
      RETURNING *
    `, [title, position, listId]);

    const io = req.app.get('io');
    io.to(`board-${list.board_id}`).emit('list-updated', result.rows[0]);

    res.json({ list: result.rows[0] });
  } catch (error) {
    console.error('Update list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete list
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const listId = req.params.id;

    // Get list and check access
    const listResult = await pool.query('SELECT * FROM lists WHERE id = $1', [listId]);
    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: 'List not found' });
    }

    const list = listResult.rows[0];

    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [list.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await pool.query('DELETE FROM lists WHERE id = $1', [listId]);

    const io = req.app.get('io');
    io.to(`board-${list.board_id}`).emit('list-deleted', { listId });

    res.json({ message: 'List deleted successfully' });
  } catch (error) {
    console.error('Delete list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Archive list
router.post('/:id/archive', authMiddleware, async (req, res) => {
  try {
    const listId = req.params.id;

    const listResult = await pool.query('SELECT * FROM lists WHERE id = $1', [listId]);
    if (listResult.rows.length === 0) {
      return res.status(404).json({ error: 'List not found' });
    }

    const list = listResult.rows[0];

    const accessCheck = await pool.query(`
      SELECT b.* FROM boards b
      LEFT JOIN board_members bm ON b.id = bm.board_id
      WHERE b.id = $1 AND (b.owner_id = $2 OR bm.user_id = $2)
    `, [list.board_id, req.user.id]);

    if (accessCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await pool.query(
      'UPDATE lists SET is_archived = true WHERE id = $1 RETURNING *',
      [listId]
    );

    const io = req.app.get('io');
    io.to(`board-${list.board_id}`).emit('list-archived', result.rows[0]);

    res.json({ list: result.rows[0] });
  } catch (error) {
    console.error('Archive list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
