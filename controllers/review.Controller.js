const Review = require("../models/review.model");
const mongoose = require("mongoose");

exports.getAllReview = async (req, res) =>{
    try {
        const review = await Review.find();
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json(error);
    }
}

exports.getReviewById = async (req, res) => {
    try {
        const review = await Review.findById(req.params.id);
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json(error);
    }
}

exports.createReview = async (req, res) => {
    try {
        const review = await Review.create(req.body);
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json(error);
    }
}

exports.updateReview = async (req, res) => {
    try {
        const review = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json(error);
    }
}

exports.deleteReview = async (req, res) => {
    try {
        const review = await Review.findByIdAndDelete(req.params.id);
        res.status(200).json(review);
    } catch (error) {
        res.status(500).json(error);
    }
}




