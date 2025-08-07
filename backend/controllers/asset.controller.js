const db = require("../models");
const Asset = db.assets;

// Create and Save a new Asset
exports.create = async (req, res) => {
  try {
    // Validate request
    if (!req.body.assetName || !req.body.userId) {
      return res.status(400).send({
        message: "Asset name and user ID are required"
      });
    }

    // Calculate total value
    const totalValue = req.body.currentValue * req.body.quantity;

    // Create an Asset
    const asset = {
      assetName: req.body.assetName,
      assetType: req.body.assetType,
      currentValue: req.body.currentValue,
      quantity: req.body.quantity,
      totalValue: totalValue,
      purchaseDate: req.body.purchaseDate,
      userId: req.body.userId
    };

    // Save Asset in the database
    const createdAsset = await Asset.create(asset);
    
    // Create initial transaction
    if (createdAsset) {
      await db.transactions.create({
        type: 'buy',
        quantity: req.body.quantity,
        pricePerUnit: req.body.currentValue,
        totalAmount: totalValue,
        assetId: createdAsset.id
      });
    }

    res.send(createdAsset);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while creating the Asset."
    });
  }
};

// Retrieve all Assets for a User
exports.findAllForUser = async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const data = await Asset.findAll({ 
      where: { userId: userId },
      include: ["transactions"]
    });
    
    res.send(data);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while retrieving assets."
    });
  }
};

// Retrieve a single Asset with id
exports.findOne = async (req, res) => {
  try {
    const id = req.params.id;
    
    const data = await Asset.findByPk(id, { include: ["user", "transactions"] });
    
    if (data) {
      res.send(data);
    } else {
      res.status(404).send({
        message: `Cannot find Asset with id=${id}.`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Error retrieving Asset with id=" + id
    });
  }
};

// Update an Asset by the id in the request
exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    const totalValue = req.body.currentValue * req.body.quantity;
    
    const [num] = await Asset.update(
      {
        ...req.body,
        totalValue: totalValue
      }, 
      {
        where: { id: id }
      }
    );
    
    if (num == 1) {
      res.send({
        message: "Asset was updated successfully."
      });
    } else {
      res.send({
        message: `Cannot update Asset with id=${id}. Maybe Asset was not found or req.body is empty!`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Error updating Asset with id=" + id
    });
  }
};

// Delete an Asset with the specified id in the request
exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    
    const num = await Asset.destroy({
      where: { id: id }
    });
    
    if (num == 1) {
      res.send({
        message: "Asset was deleted successfully!"
      });
    } else {
      res.send({
        message: `Cannot delete Asset with id=${id}. Maybe Asset was not found!`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Could not delete Asset with id=" + id
    });
  }
};

// Get portfolio summary for a user
exports.getPortfolioSummary = async (req, res) => {
  try {
    const userId = req.params.userId;
    
    const assets = await Asset.findAll({ 
      where: { userId: userId }
    });
    
    const summary = {
      totalAssets: assets.length,
      totalValue: assets.reduce((sum, asset) => sum + asset.totalValue, 0),
      byType: {}
    };
    
    assets.forEach(asset => {
      if (!summary.byType[asset.assetType]) {
        summary.byType[asset.assetType] = {
          count: 0,
          totalValue: 0
        };
      }
      summary.byType[asset.assetType].count++;
      summary.byType[asset.assetType].totalValue += asset.totalValue;
    });
    
    res.send(summary);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while retrieving portfolio summary."
    });
  }
};