"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPermitsHistoryImp = getPermitsHistoryImp;
exports.getImp = getImp;
exports.postImp = postImp;
exports.getAvailableImp = getAvailableImp;
exports.isCaptainRegistered = isCaptainRegistered;
exports.captainImp = captainImp;
/**
 * Express.js implementation of the TMA berthing API. This is a prototype
 * implementation with a number of limiations. It is enough to demonstrate that
 * a client works.
 *
 * Endpoints:
 *  GET /permit/<ID> - returns the permit with the given ID
 *  POST /permit - books a space
 *  POST /available - checks which berths are available
 *  POST /captains - registers a captain
 *
 * To install:
 * npm install
 *
 * This server can be started from the installed directory with:
 * npm run dev
 *
 * Change log:
 * Version 1.0, 18 January 2024, A Thomson, Intial version
 * Version 1.1, 25 January 2024, A Thomson, Changes for TMA02 24J
 * Version 1.2, 26 November 2024, A Thomson, Changes for EMA 24J
 *
 * Packages:
 * npm i -D typescript @types/express @types/node
 * npm install -D concurrently nodemon
 *
 * Project intialisation tasks:
 * npx tsc --init
 */
var express = require('express');
var cors = require('cors');
var bodyParser = require('body-parser');
// Import the libraries
var BerthingManager_1 = require("./libraries/BerthingManager");
var BerthingPermit_1 = require("./libraries/BerthingPermit");
var YPCBerths_1 = require("./libraries/YPCBerths");
// Create the express app
var app = express();
app.use(cors());
// Create application/json parser
var jsonParser = bodyParser.json();
// Set up the routes
var base = "/";
var port = 3001; //use a different port to the photo service
app.listen(port, function () {
    console.log("API server listening on port ".concat(port));
});
// Captain registration works the same as for the photo service.
// Admin user added for testing, remove before production.
var captains = ["admin"];
// Create the berthing manager
var berthingManager = new BerthingManager_1.BerthingManager();
// Added by me
// In ema_service/app.ts
/**
 * Implementation for retrieving all permits for a given captain.
 * @param {string} captainid - The ID of the captain.
 * @returns {string} A JSON string representing the list of permits or an error.
 */
function getPermitsHistoryImp(captainid) {
    console.log("Request to get permit history for captain: ".concat(captainid));
    var responseString = ""; // Initialize variable
    try {
        var permits = berthingManager.getPermitsForCaptain(captainid);
        if (permits && Array.isArray(permits) && permits.length > 0) { // check if array and has items
            responseString = "{ \"status\" : \"success\", \"data\" : ".concat(JSON.stringify(permits), " }");
        }
        else {
            // If no permits are found, return success with an empty data array
            responseString = "{ \"status\" : \"success\", \"data\" : [] }";
        }
    }
    catch (error) {
        console.error("Error in getPermitsHistoryImp for captain ".concat(captainid, ":"), error);
        responseString = "{ \"status\" : \"error\", \"message\" : \"An error occurred while retrieving permits.\" }";
    }
    console.log("Response from getPermitsHistoryImp for captain ".concat(captainid, ": ").concat(responseString));
    return responseString; // Single return statement
}
/**
 * The handler for the GET /permit/<ID> route.
 * Returns the permit with the given ID which must be for the captain.
 *
 * @param request   the request object.
 * @param response  the response object
 */
app.get(base + "permit/" + ":id", function (request, response) {
    if (request.query.captainid === undefined || request.query.captainid === "" || !isCaptainRegistered(request.query.captainid)) {
        response.send("{\"status\" : \"error\",\"message\" : \"Captain not registered\"}");
    }
    else {
        response.send(getImp(request.params.id.toString(), request.query.captainid));
    }
});
/**
 * The handler for the POST /permit route.
 * To book a space, the captain must provide a start time, stop time, location and captainid.
 *
 * @param request   the request object
 * @param response  the response object
 */
app.post(base + "permit/", jsonParser, function (request, response) {
    if (request.body.captainid === undefined || request.body.captainid === "" || !isCaptainRegistered(request.body.captainid)) {
        response.send("{\"status\" : \"error\",\"message\" : \"Captain not registered\"}");
    }
    else {
        response.send(postImp(request.body.captainid, request.body.location, request.body.startTime, request.body.stopTime));
    }
});
/**
 * The handler for the GET /available route.
 * To check which berths are available, the captain must provide a start time, stop time and captainid.
 *
 * @param request   the request object
 * @param response  the response object
 */
app.get(base + "available", function (request, response) {
    if (request.query.captainid === undefined || request.query.captainid === "" || !isCaptainRegistered(request.query.captainid)) {
        response.send("{\"status\" : \"error\",\"message\" : \"Captain not registered\"}");
    }
    else {
        response.send(getAvailableImp(request.query.captainid, request.query.startTime, request.query.stopTime));
    }
});
/**
 * The handler for the POST /captains route.
 *
 * @param request   the request object
 * @param response  the response object
 
app.post(base + "captains", jsonParser, (request: any, response: any) => {
    response.send(captainImp(request.body.captainid));
});
*/
/**
 * Handles POST requests to the /captains endpoint. This route is responsible for
 * both registering a new captain and logging in (retrieving) an existing one.
 * The specific action is determined by the 'intent' property in the request body.
 * @route POST /captains
 * @param {string} request.body.captainid - The name of the captain being registered or logged in.
 * @param {('register' | 'login')} request.body.intent - The action to be performed by the service.
 * @returns {string} A JSON string containing the operation status and captain details or an error message.
 */
app.post(base + "captains", jsonParser, function (request, response) {
    var _a = request.body, captainid = _a.captainid, intent = _a.intent;
    // Basic validation for intent (captainid is validated within captainImp)
    if (!intent || (intent !== 'register' && intent !== 'login')) {
        // Send an error JSON string, similar to how captainImp does
        return response.send("{\"status\" : \"error\", \"message\" : \"Missing or invalid 'intent'.\"}");
    }
    if (!captainid || String(captainid).trim() === "") {
        return response.send("{\"status\" : \"error\", \"message\" : \"Missing or empty 'captainid'.\"}");
    }
    var resultString = captainImp(String(captainid), intent);
    response.send(resultString); // Send the JSON string directly
});
// Added by Mike, the new route handler:
/**
 * The handler for the GET /permits route (e.g., /permits?captainid=XXX).
 * Returns all permits for the specified captain.
 * @param request   the request object.
 * @param response  the response object
 */
app.get(base + "permits", function (request, response) {
    var captainidFromQuery = request.query.captainid;
    // Reusing your existing validation pattern
    if (captainidFromQuery === undefined || captainidFromQuery === "" || !isCaptainRegistered(captainidFromQuery)) {
        response.send("{\"status\" : \"error\",\"message\" : \"Captain not registered or captainid missing.\"}");
    }
    else {
        // Call your existing getPermitsForCaptainImp function
        response.send(getPermitsHistoryImp(captainidFromQuery));
    }
});
/**
 * The implementation of the GET /permit route.
 *
 * If the optional id parameter is provided then only the permit with that ticket id
 * will be returned.
 *
 * @param captainid  the captain making the request
 * @param id  the ticket of the permit to return
 * @returns       a JSON string representing a list of permit(s)
 */
function getImp(captain, id) {
    console.log("Request to GET permit: " + id);
    var response = "";
    var result = [];
    var permit = berthingManager.getPermitByTicket(id);
    if (permit !== undefined && permit.booker === captain) {
        result = [permit];
    }
    // Create the response
    if (result.length > 0) {
        response = "{ \"status\" : \"success\", \"data\" : " + JSON.stringify(result) + "}";
    }
    else {
        response = "{ \"status\" : \"error\", \"message\" : \"No matching records\"}";
    }
    console.log("Response from GET permit: " + response);
    return response;
}
/**
 * The implementation of the POST /permit route. This will add a new permit
 * to the database.
 *
 * @param captainid    the captain making the request
 * @param location  the location of the permit
 * @param startTime the start time of the permit
 * @param stopTime  the stop time of the permit
 * @returns         if sucessful a JSON string representing a list of permit(s)
 */
function postImp(captainid, location, startTime, endTime) {
    console.log("Request to POST permit: " + captainid + ", " + location + ", " + startTime + ", " + endTime);
    var response = "";
    var locationCoordinate = YPCBerths_1.boatWharfCoordinates.find(function (coordinate) { return coordinate.name === location; });
    if (locationCoordinate) {
        var permit = new BerthingPermit_1.BerthingPermit(startTime, endTime, locationCoordinate, captainid);
        if (berthingManager.addPermit(permit)) {
            response = "{\"status\" : \"success\", \"data\" : [" + permit.stringify() + "]}";
        }
        else {
            response = "{\"status\" : \"error\",\"message\" : \"Berth not available\"}";
        }
    }
    else {
        response = "{\"status\" : \"error\",\"message\" : \"Invalid location\"}";
    }
    console.log("Response from POST permit: " + response);
    return response;
}
// In ema_service/app.ts
// Ensure 'berthingManager' and 'boatWharfCoordinates' are defined and accessible
/**
 * The implementation of the GET /available route. This will return a list of
 * all the available berths for the given time period.
 * @param {string} captainid - The ID of the captain making the request.
 * @param {string} startTimeFromQuery - The start time of the desired period (as an ISO 8601 date string from the query).
 * @param {string} stopTimeFromQuery - The end time of the desired period (as an ISO 8601 date string from the query).
 * @returns {string} A JSON string representing the list of available berths or an error message.
 */
function getAvailableImp(captainid, startTimeFromQuery, stopTimeFromQuery) {
    console.log("Request to GET /available for captain: ".concat(captainid, ", from: ").concat(startTimeFromQuery, ", to: ").concat(stopTimeFromQuery));
    // Convert the incoming string parameters from the query into actual Date objects
    var startDate = new Date(startTimeFromQuery);
    var stopDate = new Date(stopTimeFromQuery);
    // Basic validation for the parsed dates
    if (isNaN(startDate.getTime()) || isNaN(stopDate.getTime())) {
        console.error("Error parsing dates in getAvailableImp. Original strings were:", startTimeFromQuery, stopTimeFromQuery);
        return "{\"status\" : \"error\", \"message\" : \"Invalid date format provided. Dates should be in ISO 8601 format (e.g., YYYY-MM-DDTHH:mm:ss.sssZ).\"}";
    }
    if (startDate >= stopDate) {
        console.warn("Warning in getAvailableImp: Start time is not before stop time.");
        return "{\"status\" : \"error\", \"message\" : \"Start time must be before stop time.\"}";
    }
    var responseString = "";
    // Now, call berthingManager.findAvailableBerths with the actual Date objects
    var result = berthingManager.findAvailableBerths(startDate, stopDate, YPCBerths_1.boatWharfCoordinates);
    if (result && result.length > 0) { // Check if result is not null/undefined and has items
        responseString = "{ \"status\" : \"success\", \"data\" : ".concat(JSON.stringify(result), " }");
    }
    else {
        responseString = "{ \"status\" : \"error\", \"message\" : \"No available berths found for the selected period.\" }";
    }
    console.log("Response from GET /available: " + responseString);
    return responseString;
}
/**
 * The implementation of the GET /available route. This will return a list of
 * all the available berths for the given time period.
 *
 * @param captainid    the captain making the request
 * @param startTime the start time of the permit
 * @param stopTime  the stop time of the permit
 * @returns         a JSON string representing the photo
 
export function getAvailableImp(captainid: string, startTime: Date, stopTime: Date): string {
    console.log("Request to POST available: " + captainid + ", " + startTime + ", " + stopTime);

    let response = "";
    let result = berthingManager.findAvailableBerths(startTime, stopTime, boatWharfCoordinates);

    if (result.length > 0) {
        response = "{ \"status\" : \"success\", \"data\" : " + JSON.stringify(result) + "}";
    }
    else {
        response = "{ \"status\" : \"error\", \"message\" : \"No matching records\"}";
    }

    console.log("Response from POST available: " + response);
    return response;
}
*/
/**
 * Check if a captain is registered
 *
 * @param captainid the captainid to check
 * @returns true if the captain is registered
 */
function isCaptainRegistered(captainid) {
    var found = false;
    captains.forEach(function (captain) {
        if (captain != null && captain === captainid) {
            found = true;
        }
        ;
    });
    return found;
}
/**
 * Implementation of the POST /captains route. This will register a captain
 *
 * If the captain is already registered then an error is returned.
 *
 * @param captainid the captainid to register
 * @returns a JSON string representing the result

export function captainImp(captainid:string):string{
    console.log("Request to captains: "+captainid);

    let found = false;
    captains.forEach(function (captain: string){
        if (captain!= null && captain === captainid) {
            found = true;
        };
    });

    let response = "";
    if (found){
        response = "{\"status\" : \"error\", \"message\" : \"Captain already registered\"}";
    }
    else {
        captains.push(captainid);
        response = "{\"status\" : \"success\"}";
    }
            
    console.log("Response from captains: "+response);
    return response;
}
*/
/**
 * Implementation of the POST /captains route. This will register a captain
 *
 * If the captain is already registered then an error is returned.
 *
 * @param captainid the captainid to register
 * @param intent    the intent of the request (register or login)
 * @returns a JSON string representing the result
 */
function captainImp(captainid, intent) {
    console.log("Request to captainImp for ID: ".concat(captainid, ", Intent: ").concat(intent));
    if (!captainid || captainid.trim() === "") {
        return "{\"status\" : \"error\", \"message\" : \"Captain name cannot be empty.\"}";
    }
    var isExisting = isCaptainRegistered(captainid);
    var responseString = ""; // We will build a JSON string
    if (intent === 'register') {
        if (isExisting) {
            // User tried to register an existing name - send error string
            responseString = "{\"status\" : \"error\", \"message\" : \"Captain name '".concat(captainid, "' already exists. Please Login.\"}");
        }
        else {
            // New user, successful registration - send success string with captainId
            captains.push(captainid);
            responseString = "{\"status\" : \"success\", \"message\" : \"Captain '".concat(captainid, "' registered successfully.\", \"captainId\": \"").concat(captainid, "\"}");
        }
    }
    else if (intent === 'login') { // Intent is to 'login'
        if (isExisting) {
            // Existing user, successful login - send success string with captainId
            responseString = "{\"status\" : \"success\", \"message\" : \"Welcome back, ".concat(captainid, "!\", \"captainId\": \"").concat(captainid, "\"}");
        }
        else {
            // User tried to login with a name that doesn't exist - send error string
            responseString = "{\"status\" : \"error\", \"message\" : \"Captain name '".concat(captainid, "' not found. Please Register.\"}");
        }
    }
    else {
        // Invalid intent - send error string
        responseString = "{\"status\" : \"error\", \"message\" : \"Invalid operation intent.\"}";
    }
    console.log("Response string from captainImp: " + responseString);
    return responseString;
}
