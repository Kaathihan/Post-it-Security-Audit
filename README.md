# Post-It Web Application

![post-it-branding (3)](https://github.com/user-attachments/assets/bcfa04be-c143-4fdb-bfd9-0ebc832b0390)

## Description
The Post-It Web Application is a social media platform inspired by popular sites like Twitter and Reddit. It allows users to freely express their thoughts and share stories with others. Developed as part of the Web App Development course at Ontario Tech University, this project showcases skills in full-stack development using the MEVN stack (MongoDB, Express, Vue, Node).

## Table of Contents
- [About Post-It](#about-post-it)
- [Stack](#stack)
- [Installation](#installation)
- [Usage](#usage)
- [Demo](#demo)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Technologies Used](#technologies-used)
- [Contributors](#contributors)
- [Contributing](#contributing)

## About Post-It
Post-It is designed to provide users with a platform for free speech and sharing moments that matter. Users can sign up for free, create posts, and engage with a community of like-minded individuals.

## Stack
- **Front-end**: Vue.js
- **Back-end**: Node.js, Express
- **Database**: MongoDB
- **Node Version**: 16.1.0

## Installation

### Prerequisites
- Node.js (version 16.1.0)
- npm

### Steps
1. **Clone the repository:**
   ```bash
   git clone https://github.com/Kaathihan/Web-App-Development.git
   cd Web-App-Development
   ```
2. **Install dependencies for both halves:**
   ```bash
   (cd client && npm install)
   (cd server && npm install)
   ```
3. **Point the server at your own MongoDB.** Copy the template and fill in a connection string (a free MongoDB Atlas cluster or a local `mongod` works):
   ```bash
   cp server/.env.example server/.env
   ```
   `server/.env` is git-ignored. Never commit it.
4. **Build the client and start the server:**
   ```bash
   cd server
   npm run deploy
   ```
5. **Open** `http://localhost:3000/`.

### Usage
Sign up for an account on the landing page, then create and browse posts. (The `test@test.com` demo account existed only on the original course database.)

### Demo
Watch the demo video to see the application in action: [Demo Video](https://www.youtube.com/watch?v=WcF2pAM4968)

### Deployment
The application is deployed on DigitalOcean, utilizing Droplets for cloud-based infrastructure.

### Project Structure
```
Web-App-Development/
├── client/            Vue 3 front end (Vue Router, Vuex, ApexCharts, D3)
│   └── src/
│       ├── apis/
│       ├── components/
│       ├── router/
│       ├── store/
│       └── views/
└── server/            Express API + static host for client/dist
    ├── auth/          Passport local strategy
    ├── controllers/
    ├── database/      Mongoose connection (reads URI_KEY)
    ├── model/
    ├── .env.example
    └── server.js
```

### Technologies Used
- Front-end: Vue.js
- Back-end: Node.js, Express
- Database: MongoDB
- Deployment: DigitalOcean

### Contributors
- Preet Panchal
- Eihab Syed
- Fahad Bhatti
- Kaathihan Luxmachandran
- Sukhpreet Bansal

### Contributing
Contributions are welcome:

1. Fork the repository.
2. Create a branch: `git checkout -b feature/YourFeature`
3. Commit your changes: `git commit -m "Add some feature"`
4. Push the branch: `git push origin feature/YourFeature`
5. Open a pull request.
