const User = require('./User');
const Board = require('./Board');
const List = require('./List');
const Card = require('./Card');
const {
  Label,
  Comment,
  Checklist,
  Attachment,
  BoardMember,
  CardMember,
  CardLabel,
  Activity,
  Notification
} = require('./index');

// User - Board relationships
User.hasMany(Board, { foreignKey: 'ownerId', as: 'ownedBoards' });
Board.belongsTo(User, { foreignKey: 'ownerId', as: 'owner' });

// Board - List relationships
Board.hasMany(List, { foreignKey: 'boardId', as: 'lists' });
List.belongsTo(Board, { foreignKey: 'boardId', as: 'board' });

// List - Card relationships
List.hasMany(Card, { foreignKey: 'listId', as: 'cards' });
Card.belongsTo(List, { foreignKey: 'listId', as: 'list' });

// User - Card relationships
User.hasMany(Card, { foreignKey: 'createdBy', as: 'createdCards' });
Card.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// Board - Label relationships
Board.hasMany(Label, { foreignKey: 'boardId', as: 'labels' });
Label.belongsTo(Board, { foreignKey: 'boardId', as: 'board' });

// Card - Comment relationships
Card.hasMany(Comment, { foreignKey: 'cardId', as: 'comments' });
Comment.belongsTo(Card, { foreignKey: 'cardId', as: 'card' });
User.hasMany(Comment, { foreignKey: 'userId', as: 'comments' });
Comment.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Card - Checklist relationships
Card.hasMany(Checklist, { foreignKey: 'cardId', as: 'checklists' });
Checklist.belongsTo(Card, { foreignKey: 'cardId', as: 'card' });

// Card - Attachment relationships
Card.hasMany(Attachment, { foreignKey: 'cardId', as: 'attachments' });
Attachment.belongsTo(Card, { foreignKey: 'cardId', as: 'card' });
User.hasMany(Attachment, { foreignKey: 'uploadedBy', as: 'uploadedAttachments' });
Attachment.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });

// Many-to-Many: Board - User (BoardMember)
Board.belongsToMany(User, { 
  through: BoardMember, 
  foreignKey: 'boardId',
  as: 'members'
});
User.belongsToMany(Board, { 
  through: BoardMember, 
  foreignKey: 'userId',
  as: 'boards'
});

// Many-to-Many: Card - User (CardMember)
Card.belongsToMany(User, { 
  through: CardMember, 
  foreignKey: 'cardId',
  as: 'members'
});
User.belongsToMany(Card, { 
  through: CardMember, 
  foreignKey: 'userId',
  as: 'assignedCards'
});

// Many-to-Many: Card - Label (CardLabel)
Card.belongsToMany(Label, { 
  through: CardLabel, 
  foreignKey: 'cardId',
  as: 'labels'
});
Label.belongsToMany(Card, { 
  through: CardLabel, 
  foreignKey: 'labelId',
  as: 'cards'
});

// Activity relationships
Board.hasMany(Activity, { foreignKey: 'boardId', as: 'activities' });
Activity.belongsTo(Board, { foreignKey: 'boardId', as: 'board' });
User.hasMany(Activity, { foreignKey: 'userId', as: 'activities' });
Activity.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Notification relationships
User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  User,
  Board,
  List,
  Card,
  Label,
  Comment,
  Checklist,
  Attachment,
  BoardMember,
  CardMember,
  CardLabel,
  Activity,
  Notification
};
