const asyncHandler = require('express-async-handler');
const mongoose = require('mongoose');
const Posts = require('../model/posts.js');
const Users = require('../model/users.js');
const { securityEvent } = require('../auth/securityLog');

// Vote lists stay on the server; clients only see the totals
const HIDDEN = '-upvoters -downvoters';

const getPosts = asyncHandler(async (req, res) => {
  res.status(200).json(await Posts.find({}, HIDDEN));
});

const getPostsByUser = asyncHandler(async (req, res) => {
  res.status(200).json(await Posts.find({ userid: req.params.id }, HIDDEN));
});

const createPost = asyncHandler(async (req, res) => {
  const { title, body } = req.body;
  if (typeof title !== 'string' || !title.trim() || title.length > 150) {
    return res.status(400).json({ error: 'Title must be 1 to 150 characters' });
  }
  if (typeof body !== 'string' || !body.trim() || body.length > 5000) {
    return res.status(400).json({ error: 'Post must be 1 to 5000 characters' });
  }
  // Author and owner come from the session, never from the request body
  const post = await Posts.create({
    title: title.trim(),
    body: body.trim(),
    datePosted: new Date().toISOString(),
    upvotes: 0,
    downvotes: 0,
    author: req.user.userName || `${req.user.userFirstName} ${req.user.userLastName}`,
    userid: req.user.userId,
  });
  await Users.updateOne({ _id: req.user.userId }, { $push: { posts: post._id } });
  res.status(201).json(await Posts.findById(post._id, HIDDEN));
});

const deletePost = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid post id' });
  const post = await Posts.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (String(post.userid) !== String(req.user.userId)) {
    securityEvent(req, 'forbidden_delete_attempt', { postId: String(post._id) });
    return res.status(403).json({ error: 'You can only delete your own posts' });
  }
  await Posts.deleteOne({ _id: post._id });
  await Users.updateOne({ _id: post.userid }, { $pull: { posts: post._id } });
  res.status(200).json({ deletedCount: 1 });
});

// One vote per user per post; voting the other way switches the vote
const updatePost = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid post id' });
  const { type } = req.body;
  if (type !== 'upVote' && type !== 'downVote') return res.status(400).json({ error: 'type must be upVote or downVote' });
  const post = await Posts.findById(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const me = String(req.user.userId);
  const up = post.upvoters.map(String);
  const down = post.downvoters.map(String);
  if ((type === 'upVote' && up.includes(me)) || (type === 'downVote' && down.includes(me))) {
    return res.status(409).json({ error: 'You already voted on this post' });
  }
  post.upvoters = up.filter((id) => id !== me);
  post.downvoters = down.filter((id) => id !== me);
  (type === 'upVote' ? post.upvoters : post.downvoters).push(me);
  post.upvotes = post.upvoters.length;
  post.downvotes = post.downvoters.length;
  await post.save();
  res.status(200).json({ _id: post._id, upvotes: post.upvotes, downvotes: post.downvotes });
});

module.exports = { getPosts, createPost, getPostsByUser, deletePost, updatePost };
