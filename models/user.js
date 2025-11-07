const mongoose = require('mongoose');

const userSchema = mongoose.Schema({
    name: String,
    email: String,
    password: String,
    balance: {
        type: Number,
        default: 0
    },
    expenses: [{
        category: String,
        amount: Number,
        date: { type: Date, default: Date.now }
    }]
});

module.exports = mongoose.model("user", userSchema);
