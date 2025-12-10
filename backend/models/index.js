const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Label Model
const Label = sequelize.define('Label', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  color: {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: '#61BD4F'
  },
  boardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Board',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
});

// Comment Model
const Comment = sequelize.define('Comment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  text: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  cardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Card',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    }
  }
});

// Checklist Model
const Checklist = sequelize.define('Checklist', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  items: {
    type: DataTypes.JSONB,
    defaultValue: []
  },
  cardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Card',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
});

// Attachment Model
const Attachment = sequelize.define('Attachment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  url: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false
  },
  size: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  cardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Card',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  uploadedBy: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    }
  }
});

// Board Member Model (Join Table)
const BoardMember = sequelize.define('BoardMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  role: {
    type: DataTypes.ENUM('owner', 'admin', 'member'),
    defaultValue: 'member'
  },
  boardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Board',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['boardId', 'userId']
    }
  ]
});

// Card Member Model (Join Table)
const CardMember = sequelize.define('CardMember', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  cardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Card',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['cardId', 'userId']
    }
  ]
});

// Card Label Model (Join Table)
const CardLabel = sequelize.define('CardLabel', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  cardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Card',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  labelId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Label',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
}, {
  indexes: [
    {
      unique: true,
      fields: ['cardId', 'labelId']
    }
  ]
});

// Activity Model
const Activity = sequelize.define('Activity', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false
  },
  action: {
    type: DataTypes.STRING,
    allowNull: false
  },
  entityType: {
    type: DataTypes.ENUM('board', 'list', 'card', 'comment'),
    allowNull: false
  },
  entityId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  data: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  boardId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'Board',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    }
  }
});

// Notification Model
const Notification = sequelize.define('Notification', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  data: {
    type: DataTypes.JSONB,
    defaultValue: {}
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'User',
      key: 'id'
    },
    onDelete: 'CASCADE'
  }
});

module.exports = {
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
