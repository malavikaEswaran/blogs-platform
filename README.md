# Blog Platform with Comments

A full-stack blog platform built with **Node.js**, **Express**, **SQLite** (`node:sqlite`), and plain **HTML, CSS, and JavaScript**.

## Features

- **User Authentication**: Register, log in, and log out with `HttpOnly` session cookies and salted `scrypt` password hashing.
- **Blog Posts**: Create, read, update, and delete posts. Only the post author can edit or delete their posts.
- **Comments**: Logged-in users can comment on any post and delete only their own comments.
- **Security**: Parameterized SQL queries to prevent SQL injection, safe DOM rendering (`textContent`) to prevent XSS, and server-side input validation.
- **Responsive Design**: Clean layout for both mobile and desktop screens.

## Requirements

- **Node.js 22.13+** (uses the built-in `node:sqlite` module)

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

3. Open your browser and visit:
   ```
   http://localhost:3000
   ```

The SQLite database (`blog.db`) is created automatically on first startup.

## API Route Table

| Method | Endpoint | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Register a new user and create a session |
| `POST` | `/api/auth/login` | No | Log in with email and password |
| `POST` | `/api/auth/logout` | Yes | Log out and delete the current session |
| `GET` | `/api/auth/me` | Optional | Return the currently authenticated user |
| `GET` | `/api/posts` | No | List all posts with author and comment count |
| `GET` | `/api/posts/:id` | No | Get a single post and its comments |
| `POST` | `/api/posts` | Yes | Create a new blog post |
| `PUT` | `/api/posts/:id` | Owner | Update a post (author only) |
| `DELETE` | `/api/posts/:id` | Owner | Delete a post (author only) |
| `POST` | `/api/posts/:id/comments` | Yes | Add a comment to a post |
| `DELETE` | `/api/comments/:id` | Owner | Delete a comment (author only) |
