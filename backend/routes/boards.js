const express = require('express');
const router = express.Router();
const {
  getBoards,
  getBoard,
  createBoard,
  updateBoard,
  deleteBoard,
  inviteMember,
  removeMember,
  getBoardActivities
} = require('../controllers/boardController');
const { protect, isBoardMember } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Board CRUD
router.route('/')
  .get(getBoards)
  .post(createBoard);

router.route('/:id')
  .get(isBoardMember(), getBoard)
  .put(isBoardMember('admin'), updateBoard)
  .delete(deleteBoard);

// Board members
router.post('/:id/members', isBoardMember('admin'), inviteMember);
router.delete('/:id/members/:userId', isBoardMember('admin'), removeMember);

// Board activities
router.get('/:id/activities', isBoardMember(), getBoardActivities);

module.exports = router;
