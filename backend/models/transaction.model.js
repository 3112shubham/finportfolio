module.exports = (sequelize, Sequelize) => {
  const Transaction = sequelize.define("transaction", {
    tDate: {
      type: Sequelize.DATE,
      defaultValue: Sequelize.NOW
    },
    type: {
      type: Sequelize.ENUM('buy', 'sell'),
      allowNull: false
    },
    quantity: {
      type: Sequelize.FLOAT,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    pricePerUnit: {
      type: Sequelize.FLOAT,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    totalAmount: {
      type: Sequelize.FLOAT,
      allowNull: false,
      validate: {
        min: 0
      }
    }
  });

  return Transaction;
};