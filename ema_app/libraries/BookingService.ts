/**
 * TM352 24J EMA, code
 *
 * Change log:
 * 18/01/2024 Autumn Thomson Intial version
 * 25/09/2024 Autumn Thomson Added comments about uri of photo, made sure an error is thrown
 *            if the services is not set up correctly.
 * 25/11/2024 Autumn Thomson Updated for 24J EMA
 * 25/03/2025 Autumn Thomson fixed bug in getBerths where stopTime was not being passed to the service
 *
 * This is the code to connect to the taxi service API provided seprately.
 *
 * The following routes are supported:
 *  getBerths - GET /available?captainid=XXX&startTime=YYYY-MM-DDTHH:MM:SSZ&endTime=YYYY-MM-DDTHH:MM:SSZ
 *  bookBerth - POST /permit
 *  registerCaptain - POST /captains
 *
 **/

import { BerthingPermit } from "./BerthingPermit";
import { Coordinate } from "./Coordinate";

// Modify the following line to replace USERID with your user id.
// To find the USERID, look at your termonal prompt when you run the service.
// For example if it is ou@jupyter-1234:~$ then the USERID is 1234
const apibase = "https://berthing-permit-manager.onrender.com/";

// api to run my service locally
//const apibase = "http://localhost:3001/";

// Warn if the USERID is not set
if (apibase.includes("USERID")) {
  throw "You need to set the USERID in the BookingService.ts file";
}

// For local install try
// const apibase = "http://localhost:3001/permit/";

// TypeScript interface for the response from the service
export interface Captain {
  id: string; // Will store the captain's name (which is their ID in this system)
  name: string; // Will also store the captain's name
  message?: string; // Message field for any additional information
}

/**
 * Gets a list of all the aviable berths for a given time.
 *
 * error handling: throws an error if the service returns an error
 *
 * @param captainid  the captain id
 * @param startTime the start time of the berth
 * @param stopTime the stop time of the berth
 * @returns       a list of all the available berths, as a list of coordinates
 */
export async function getBerths(
  captainid: string,
  startTime: Date,
  stopTime: Date,
): Promise<any> {
  const response = await fetch(
    apibase +
      "available?captainid=" +
      captainid +
      "&startTime=" +
      startTime.toISOString() +
      "&stopTime=" +
      stopTime.toISOString(),
  );

  if (!response.ok) {
    const message = "An error has occurred  " + response.status;
    throw message;
  }

  const json = await response.json();
  const data = checkResponse(json);
  return data;
}

/**
 * Books a berth for a given time to obtain a permit
 *
 * error handling: throws an error if the service returns an error
 *
 * @param captainid  the captain id
 * @param startTime the start time of the berth
 * @param endTime the end time of the berth
 * @param location the location of the berth
 * @returns       the booking reference
 */
export async function bookBerth(
  captainid: string,
  startTime: Date,
  stopTime: Date,
  coords: Coordinate,
): Promise<BerthingPermit[]> {
  const response = await fetch(apibase + "permit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      captainid: captainid,
      startTime: startTime.toISOString(),
      stopTime: stopTime.toISOString(),
      location: coords.name,
    }),
  });

  if (!response.ok) {
    const message = "An error has occurred " + response.status;
    throw message;
  }

  const json = await response.json();
  const data = checkResponse(json);
  return parsePermits(data);
}

// My added code

/**
 * Fetches all permits issued to a specific captain.
 * @param {string} captainId The ID of the captain.
 * @returns {Promise<BerthingPermit[]>} A promise that resolves to an array of berthing permits.
 */
export async function getAllCaptainPermits(
  captainId: string,
): Promise<BerthingPermit[]> {
  // Ensure apibase ends with '/' if "permits" doesn't start with one, or vice-versa.
  // Example: if apibase = ".../proxy/3001/", then path is "permits?..."
  // Example: if apibase = ".../proxy/3001", then path is "/permits?..."
  const endpointURL = `${apibase}permits?captainid=${encodeURIComponent(captainId)}`;
  // Or if your apibase does not have a trailing slash:
  // const endpointURL = `<span class="math-inline">\{apibase\}/permits?captainid\=</span>{encodeURIComponent(captainId)}`;

  console.log("Fetching all permits for captain from:", endpointURL);

  try {
    const response = await fetch(endpointURL);
    const jsonData = await response.json(); // Assuming backend sends JSON object directly or JSON string that gets parsed

    if (!response.ok) {
      // Backend should send JSON like {status: "error", message: "..."} with appropriate HTTP status
      throw new Error(
        jsonData.message || `Failed to fetch permits: HTTP ${response.status}`,
      );
    }

    // Assuming successful response from backend is { status: "success", data: [permits_array] }
    // and checkResponse handles this structure.
    const processedResponse = checkResponse(jsonData);

    // 'processedResponse' should now be the array of raw permit data.
    // Use your existing parsePermits function to convert them.
    return parsePermits(processedResponse); // parsePermits should handle if processedResponse is empty array
  } catch (error: any) {
    const errorMessage =
      error.message ||
      "An unexpected error occurred while fetching permit history.";
    console.error("Error in getAllCaptainPermits:", errorMessage);
    throw new Error(errorMessage);
  }
}

/**
 * A helper function to parse BerthingPermits from a JSON object.
 * Convert data to a list of BerthtingPermit by parsing the string dates into Date objects.
 *
 * @param permits returns a list of pased BerthingPermits.
 */
function parsePermits(permits: any): BerthingPermit[] {
  const result = permits.map((permit: any) => {
    const bp = new BerthingPermit(
      new Date(permit.startTime),
      new Date(permit.stopTime),
      permit.location,
      permit.booker,
      permit.ticket,
    );
    return bp;
  });

  return result;
}

/**
 * Allows a captainid to be registered with the service. This is required before any other
 * operations can be performed.
 *
 * error handling: throws an error if the service returns an error
 *
 * @param captainid  the captain id to register
 * @returns       ther server response
 */

// function to register captain
export async function registerCaptain(
  captainid: string,
  intent: "register" | "login",
): Promise<Captain> {
  const endpoint = `${apibase}captains`;

  console.log(
    `Calling registerCaptain (EMA modified): ID=${captainid}, Intent=${intent}, Endpoint=${endpoint}`,
  );

  try {
    const response = await fetch(endpoint, {
      // Using 'response' for the fetch result
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ captainid: captainid, intent: intent }), // Send intent
    });

    // Get the JSON data from the response.
    // Your backend now sends proper JSON with HTTP status codes.
    const jsonData = await response.json();

    if (!response.ok) {
      // If HTTP status code is not in the 200-299 range (e.g., 400, 404, 409 from your backend)
      // jsonData should contain { status: "error", message: "..." } from our backend.
      // Throw an error with the message from the backend's JSON response if available.
      throw new Error(
        jsonData.message || `Request failed with status ${response.status}`,
      );
    }

    // If response.ok is true (HTTP 200 for login, 201 for register from our backend),
    // jsonData should be { status: "success", message: "...", captainId: "..." }

    // Now, use your existing checkResponse function.
    // If jsonData.status is "success", checkResponse will return the jsonData object itself
    // (because our specific captain response doesn't have a nested 'data' field).
    // If jsonData.status is not "success" (which shouldn't happen if response.ok was true
    // and backend is consistent, but good to have checkResponse), checkResponse will throw.
    const processedResult = checkResponse(jsonData);

    if (processedResult.captainId) {
      // We have success and the captainId from the backend response
      return {
        id: processedResult.captainId,
        name: processedResult.captainId,
        message: processedResult.message,
      };
    } else {
      // This means status was "success" (passed checkResponse) but captainId was missing
      // from the backend response, which shouldn't happen with our corrected backend 'captainImp'.
      throw new Error(
        processedResult.message ||
          "Captain action successful but captainId missing in response data.",
      );
    }
  } catch (error: any) {
    // This catches network errors from fetch() itself, or errors explicitly thrown above.
    const errorMessage =
      error.message || `An unexpected error occurred during captain ${intent}.`;
    console.error(
      `Error in registerCaptain (intent: ${intent}):`,
      errorMessage,
    );
    throw new Error(errorMessage); // Re-throw for App.tsx to handle
  }
}

/**
 * Checks the JSON response for errors and handles them
 *
 * @param  response  the JSON object recived from the service
 * @return processes response
 */
function checkResponse(response: any): any {
  if (response.status != "success") {
    throw response.message;
  } else if (response.data) {
    return response.data;
  } else {
    return response;
  }
}
