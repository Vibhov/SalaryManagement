require('dotenv').config();
const express = require('express');
const app = express();
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

// Models
const userModel = require('./models/user');

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI);

// App Settings
app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({extended: true}));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());

//  ROUTES //

// Landing / Register Page
app.get('/', (req, res) => {
    res.render('index');   // registration page
});

// Login Page
app.get('/login', (req, res) => {
    res.render('login');
});

// Profile / Wallet Dashboard
app.get('/wallet', isLoggedIn, async (req, res) => {
    let user = await userModel.findById(req.user.userid);
    res.render('wallet', { user });
});

// Register User
app.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        
        let oldUser = await userModel.findOne({email});
        if(oldUser) return res.send("User already exists");

        bcrypt.genSalt(10, (err, salt) => {
            bcrypt.hash(password, salt, async (err, hash) => {
                let newUser = await userModel.create({
                    name,
                    email,
                    password: hash,
                    balance: 0,
                    expenses: []
                });

                const token = jwt.sign({email: email, userid: newUser._id}, process.env.JWT_SECRET);
                res.cookie('token', token);
                res.redirect('/wallet');
            });
        });

    } catch(err) {
        res.send("Error registering user");
        console.log(err);
    }
});

// Login User
app.post('/login', async (req, res) => {
    try {
        const {email, password} = req.body;
        const user = await userModel.findOne({email});
        if(!user) return res.send("User not found");

        bcrypt.compare(password, user.password, function(err, result) {
            if(result) {
                const token = jwt.sign({email: email, userid: user._id}, process.env.JWT_SECRET);
                res.cookie('token', token);
                res.redirect('/wallet');
            } else {
                res.redirect('/login');
            }
        });

    } catch(err) {
        res.send("Login Error");
        console.log(err);
    }
});

// Logout User
app.get('/logout', (req, res) => {
    res.cookie('token', '');
    res.redirect('/login');
});

// Deposit Page
app.get('/deposit', isLoggedIn, (req, res) => {
    res.render('deposit');
});

app.post('/deposit', isLoggedIn, async (req, res) => {
    const { amount } = req.body;
    let user = await userModel.findById(req.user.userid);

    user.balance += Number(amount);
    user.expenses.push({ category: "deposit", amount: Number(amount) });

    await user.save();
    res.redirect('/wallet');
});


// Withdraw Page
app.get('/withdraw', isLoggedIn, (req, res) => {
    res.render('withdraw');
});

// Withdraw Money
app.post('/withdraw', isLoggedIn, async (req, res) => {
    const { category, amount } = req.body;
    let user = await userModel.findById(req.user.userid);

    user.balance -= Number(amount);
    user.expenses.push({ category, amount: -Number(amount) });

    await user.save();
    res.redirect('/wallet');
});

// ================= MIDDLEWARE ================= //
function isLoggedIn(req, res, next) {
    if(!req.cookies.token) return res.redirect('/login');

    try {
        let data = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
        req.user = data;
        next();
    } catch {
        res.redirect('/login');
    }
}

// START SERVER //
app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});
