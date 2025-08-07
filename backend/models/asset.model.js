module.exports = (sequelize, Sequelize) => {
  const Asset = sequelize.define("asset", {
    assetName: {
      type: Sequelize.STRING,
      allowNull: false
    },
    assetType: {
      type: Sequelize.ENUM('stock', 'bond', 'real estate', 'crypto', 'other'),
      allowNull: false
    },
    currentValue: {
      type: Sequelize.FLOAT,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    quantity: {
      type: Sequelize.FLOAT,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    purchaseDate: {
      type: Sequelize.DATEONLY,
      allowNull: false
    }
  }, {
    hooks: {
      beforeValidate: (asset) => {
        if (asset.currentValue && asset.quantity) {
          asset.totalValue = asset.currentValue * asset.quantity;
        }
      }
    }
  });

  return Asset;
};