import User from '../models/User.js';

// Get all users
export const getUsers = async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//get current user
export const getCurrentUser = async (req, res) => {
  try {
    const user = req.user; // set by protect middleware
    if (!user) return res.status(404).json({ message: "User not found" });
    console.log(user);
    res.json({ name: user.name, id: user._id }); // send only the name if that's what frontend wants
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


// Create a new user
export const createUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const user = new User({ name, email, password });
    const savedUser = await user.save();
    res.status(201).json(savedUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
