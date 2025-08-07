const db = require("../models");
const User = db.users;

// Create and Save a new User
exports.create = async (req, res) => {
  try {
    // Validate request
    if (!req.body.name || !req.body.email) {
      return res.status(400).send({
        message: "Name and email are required"
      });
    }

    // Create a User
    const user = {
      name: req.body.name,
      email: req.body.email,
      contact: req.body.contact || null
    };

    // Save User in the database
    const data = await User.create(user);
    res.send(data);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while creating the User."
    });
  }
};

// Retrieve all Users from the database
exports.findAll = async (req, res) => {
  try {
    const data = await User.findAll();
    res.send(data);
  } catch (err) {
    res.status(500).send({
      message: err.message || "Some error occurred while retrieving users."
    });
  }
};

// Find a single User with an id
exports.findOne = async (req, res) => {
  try {
    const id = req.params.id;
    const data = await User.findByPk(id);
    
    if (data) {
      res.send(data);
    } else {
      res.status(404).send({
        message: `Cannot find User with id=${id}.`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Error retrieving User with id=" + id
    });
  }
};

// Update a User by the id in the request
exports.update = async (req, res) => {
  try {
    const id = req.params.id;
    
    const [num] = await User.update(req.body, {
      where: { id: id }
    });
    
    if (num == 1) {
      res.send({
        message: "User was updated successfully."
      });
    } else {
      res.send({
        message: `Cannot update User with id=${id}. Maybe User was not found or req.body is empty!`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Error updating User with id=" + id
    });
  }
};

// Delete a User with the specified id in the request
exports.delete = async (req, res) => {
  try {
    const id = req.params.id;
    
    const num = await User.destroy({
      where: { id: id }
    });
    
    if (num == 1) {
      res.send({
        message: "User was deleted successfully!"
      });
    } else {
      res.send({
        message: `Cannot delete User with id=${id}. Maybe User was not found!`
      });
    }
  } catch (err) {
    res.status(500).send({
      message: "Could not delete User with id=" + id
    });
  }
};