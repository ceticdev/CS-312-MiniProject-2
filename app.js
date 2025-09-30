// Import the Express framework, which is used to create and manage the server.
import express from 'express';

// Import the routes for the application from the routes/index.js file.
import indexRoutes from './routes/index.js';

// Create an instance of the Express application.
const app = express();

// Set the view engine to EJS (Embedded JavaScript), which allows for dynamic HTML generation.
app.set('view engine', 'ejs');

// Serve static files (like CSS and client-side JavaScript) from the 'public' directory.
app.use(express.static('public'));

// Use middleware to parse incoming request bodies with URL-encoded payloads.
// The 'extended: true' option allows for rich objects and arrays to be encoded into the URL-encoded format.
app.use(express.urlencoded({ extended: true }));

// Mount the imported routes on the root path of the application.
app.use('/', indexRoutes);

// Start the server and have it listen on port 3000 for incoming connections.
app.listen(3000, () => {
  // Log a message to the console once the server is running.
  console.log('Server is running on port 3000');
});