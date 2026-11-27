/**
 * An prototype app for the TM352 24J EMA senario. 
 * 
 * Please read the EMA question carefully to understand the requirements of the app. The app as provided 
 * implements the basic functionality required for the EMA. You will need to add additional functionality.
 * 
 * To install:
 * npm ci
 * cd web
 * npm ci
 * 
 * Please ensure that all libraries are installed within the ema_app directory, and are listed in the 
 * package.json file. If this does not happen the app will not run correctly when it is marked.
 *
 * This app can be started from the web directory with:
 * npm run dev
 * 
 * Limitations/assumptions:
 * Please add your own!
 * 
 * Libraries used:
 * - react-native-ui-datepicker
 * 
 * https://github.com/farhoudshapouran/react-native-ui-datepicker
 * This library is used to provide a date and time picker. It is complex so read the documentation
 * carefully and take care to test it works as expected if you use different settings to those provided
 * in the provided code below. Some of the functionality does not appear to work well on a web platform.
 *
 * Change log:
 * Version 1.0, 18 January 2024, A Thomson, Intial version
 * Version 1.1, 27 February 2024, A Thomson, Updated following feedback
 * Version 1.2, 25 September 2024, A Thomson, revised for 24J TMA02. Many small changes for the 
 *            TMA, including the senario, and image uri handling. Tweaks made to ensure that
 *            no errors are shown with typescript.
 * Version 1.3, 17 October 2024, A Thomson, Updated for 24J EMA. 
 * 
 * Testing completed:
 * 27/02/2024: Autumn Thomson, Initial testing using the web platform on the VCL.
 *             This code was used as a base and the solution code was added. It was 
 *             confirmed that the EMA requirements were met.
 * 25/09/2024: Autumn Thomson, Retested the code to ensure it works with the TMA requirements.
 * 25/03/2025: Mark Hall, Restested for the EMA submission procedures.
 * 30/05/25: This app was tested by Michael Heath using a local server.
 */

import React from 'react';
// Added TextInput 
import { StyleSheet, ImageBackground, Button, Text, SafeAreaView, View, TextInput, Pressable } from 'react-native';
import MapView from './components/MapView';
import DateTimePicker from 'react-native-ui-datepicker';
import { BerthingPermit } from './libraries/BerthingPermit';
import PermitView from './components/PermitView';
// Added import for registerCaptain and Captain from BookingService
import { registerCaptain, Captain, getBerths, bookBerth, getAllCaptainPermits } from './libraries/BookingService';
import { Coordinate } from './libraries/Coordinate';



const App = () => {
  // Addd for updated select user function NEEDS MORE COMMENTS
  const [captainNameInput, setCaptainNameInput] = React.useState("");
  const [currentCaptain, setCurrentCaptain] = React.useState<Captain | null>(null); // Captain should be imported or defined
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // let captain = "admin"; // added for testing only remove in production
  const [startDateTime, setStartDateTime] = React.useState(new Date());
  const [endDateTime, setEndDateTime] = React.useState(new Date());
  const [berths, setBerths] = React.useState([]);

  // Stage is used to control the flow of the app, such that the captain
  // is asked to login, then select the period, then select the berth, and finally
  // view the permit.
  const [stage, setStage] = React.useState("selectUser");
  const [permit, setPermit] = React.useState<BerthingPermit[]>([]);

  // Added for the permit history
  const [permitHistory, setPermitHistory] = React.useState<BerthingPermit[]>([]);

  /**  Skip registration for existing captains for currant captain
  const login = async () => {
    if (captain == "") {
      alert("No captain name entered");
      return;
    }
    setStage("selectPeriod");
  }
  */

  /**
  * Handles both user registration and login actions based on the provided intent.
  * It first validates the captain name input to ensure it's not empty before 
  * proceeding to interact with the backend service.
  * @param {('register' | 'login')} intent - Specifies whether the user is 
  * attempting to register a new account or log in with an existing name.
  * @async
  */
  const handleCaptainAction = async (intent: 'register' | 'login') => {
    if (captainNameInput.trim() === "") {
      setErrorMessage("Please enter your captain name.");
      return;
    }
    setErrorMessage(null); // Clear previous errors

    try {
      // Call the modified registerCaptain function from BookingService.ts
      const captainDetails = await registerCaptain(captainNameInput, intent);
      console.log("Captain Details received in App.tsx:", captainDetails); // Added for testing I need to remove

      setCurrentCaptain(captainDetails); // Store captain details { id: string, name: string }
      if (captainDetails.message) {
        alert(captainDetails.message);
      }

      setStage("selectPeriod"); // Proceed to the calendar view on success
    } catch (error: any) {
      console.error(`Captain ${intent} attempt failed:`, error.message);
      // error.message should now be the specific error from your backend
      // (e.g., "Captain name ... already exists." or "Captain name ... not found.")
      setErrorMessage(error.message || `Failed to ${intent} captain.`);
      setCurrentCaptain(null); // Ensure captain is not set on error
    }
  };

  /**
  * Triggered when the captain confirms their desired start and end times.
  * This function validates that a captain is logged in before calling the backend
  * service to fetch a list of available berths for the selected time period.
  * On success, it populates the 'berths' state and navigates the app to the 'selectBerth' stage.
  * @async
  */
  const selectPeriod = async () => {
    // 1. Check if a captain is actually logged in:
    // This is important because currentCaptain might be 'null' if no one has logged in yet.
    // Trying to access 'currentCaptain.id' when currentCaptain is null would crash the app.
    if (!currentCaptain) {
      setErrorMessage("Action required: Please login or register first.");
      setStage("selectUser"); // Send them back to the login/register screen
      return; // Stop further execution of this function
    }

    // If a captain is logged in, clear any previous error messages from other stages
    setErrorMessage(null);

    try {
      // 2. Use the logged-in captain's ID (which is their name in our setup):
      const availableBerths = await getBerths(currentCaptain.id, startDateTime, endDateTime);
      setBerths(availableBerths);
      setStage("selectBerth");
    } catch (error: any) {
      // 3. Handle potential errors from the getBerths API call:
      console.error("Failed to get berths:", error);
      setErrorMessage(error.message || "Failed to fetch available berths.");
    }
  };

  /**
  * Attempts to book a specific berth selected by the captain from the map view.
  * This function is typically called by the 'onPress' event of the MapView component.
  * It validates that a captain is logged in before calling the 'bookBerth' service.
  * On success, it sets the new permit and navigates the app to the 'viewPermit' stage.
  * @param {Coordinate} [coords] - The coordinates of the specific berth the captain selected on the map.
  * @async
  */
  // Select the berth (that is the space in which the boat will be parked)
  const selectBerth = async (coords?: Coordinate) => {
    // 1. Check if a captain is actually logged in:
    if (!currentCaptain) {
      setErrorMessage("Action required: Please login or register first to book a berth.");
      setStage("selectUser"); // Send them back to the login/register screen
      return; // Stop further execution
    }

    // If a captain is logged in, clear any previous error messages
    setErrorMessage(null);

    if (coords) {
      try {
        // 2. Use the logged-in captain's ID (which is their name in our setup):
        const p = await bookBerth(currentCaptain.id, startDateTime, endDateTime, coords);
        setPermit(p); // Assuming p is BerthingPermit[]
        alert("Berth booked successfully!"); // Consider replacing alert with an on-screen success message
        setStage("viewPermit");
      } catch (error: any) {
        // 3. Handle potential errors from the bookBerth API call:
        console.error("Failed to book berth:", error);
        setErrorMessage(error.message || "Failed to book berth.");
        // Optionally, you might want to stay on the 'selectBerth' stage if booking fails
      }
    } else {
      // This case handles if the map somehow calls selectBerth without coordinates
      console.warn("selectBerth called without coordinates.");
      // You might want to set an error message or do nothing if no coords are provided
    }
  };

  /**
   * Fetches all past and current permits for the logged-in captain.
   * This function is triggered by the 'View My Permits' button. It validates
   * that a captain is logged in, then calls the backend service to retrieve the
   * permit history, handling both success and potential API errors.
   * @async
   */
  const viewPermitHistory = async () => {
    if (!currentCaptain) {
      setErrorMessage("Please login to view your permit history.");
      setStage("selectUser");
      return;
    }
    setErrorMessage(null); // Clear previous errors

    try {
      console.log(`Workspaceing permit history for captain: ${currentCaptain.id}`);
      const history = await getAllCaptainPermits(currentCaptain.id);
      setPermitHistory(history);
      if (history.length === 0) {
        // Set a message to inform the user if they have no permits yet
        // You could use the existing errorMessage state for this, or a new one
        // For simplicity, let's use an alert for now or you can display it in the new stage.
        alert("You have no past or current permits.");
      }
      setStage("viewPermitHistory"); // Navigate to a new stage to display the history
    } catch (error: any) {
      console.error("Failed to fetch permit history:", error);
      setErrorMessage(error.message || "Could not retrieve permit history.");
      // Don't navigate, or navigate to an error view, or stay on current stage
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.mainTitle}>Yorvik Parking Company: Berth Booking</Text>

      {stage === "selectUser" && (
        <View style={styles.stageContainer}> {/* Main container for this stage */}
          <Text style={styles.label}>Please enter your name</Text>

          <TextInput
            style={styles.textInput}
            placeholder="Enter Captain Name"
            value={captainNameInput}
            onChangeText={setCaptainNameInput}
          />

          {/* Container for the stacked buttons */}
          <View style={styles.stackedButtonContainer}>
            <Pressable
              style={styles.actionButton}
              onPress={() => handleCaptainAction('register')}
            >
              <Text style={styles.actionButtonText}>Register</Text>
            </Pressable>

            <Pressable
              style={styles.actionButton} // Default blue style for same size
              onPress={() => handleCaptainAction('login')}
            >
              <Text style={styles.actionButtonText}>Continue</Text>
            </Pressable>
          </View>

          {/* Display error messages, if any */}
          {errorMessage && stage === "selectUser" && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}
        </View>
      )}

      {/* ... rest of your stages ... */}

      {/* The rest of your stages (selectPeriod, selectBerth, viewPermit) follow here... */}

      {stage === "selectPeriod" && ( // Using strict equality '==='
        <> {/* Using a React Fragment here to ensure comments and the View are grouped correctly */}
          {
            // Stage to select the start and end of the period

            // A DateTimePicker is a component that allows the user to select a date and time.
            // The date and time are stored in a Date object. The mode property is used to
            // specify the functionality of the component. The timePicker property
            // is used to specify if the user can select a time. The minDate property is used
            // to specify the earliest date that can be selected. The onChange property is a
            // callback function that is called when the user selects a date or time.
          }
          <View style={styles.stageContainer}> {/* Your main View for this stage's content */}

            <Text style={styles.dateTimePickerLabel}>
              Select START date and time for berthing:
            </Text>
            <DateTimePicker
              date={startDateTime} mode="single" timePicker={true} minDate={new Date()}
              onChange={(params) => {
                if (params.date) {
                  const newStartDate = new Date(params.date.toLocaleString());
                  setStartDateTime(newStartDate);
                  if (newStartDate > endDateTime) {
                    setEndDateTime(newStartDate);
                  }
                }
              }}
            />

            <Text style={[styles.dateTimePickerLabel, { marginTop: 20 }]}>
              Select FINISH date and time for berthing:
            </Text>
            <DateTimePicker
              date={endDateTime} mode="single" timePicker={true} minDate={startDateTime}
              onChange={(params) => {
                if (params.date) {
                  const newEndDate = new Date(params.date.toLocaleString());
                  if (newEndDate >= startDateTime) {
                    setEndDateTime(newEndDate);
                  } else {
                    setEndDateTime(startDateTime);
                  }
                }
              }}
            />

            <View style={styles.stackedButtonContainer}> {/* Reuse this if its width: '90%' and centered correctly */}
              <Pressable
                style={[styles.actionButton, { marginTop: 20 }]} // Reuse actionButton, add specific margin if needed
                onPress={selectPeriod}
              >
                <Text style={styles.actionButtonText}>Find Available Berths</Text>
              </Pressable>
            </View>

            {/* THIS IS THE BUTTON THAT USES viewPermitHistory */}
            <View style={styles.stackedButtonContainer}>
              <Pressable
                style={[styles.actionButton, { backgroundColor: '#5cb85c', marginTop: 15 }]}
                onPress={viewPermitHistory} // <<<< MAKE SURE THIS onPress IS SET
              >
                <Text style={styles.actionButtonText}>View My Permits</Text>
              </Pressable>
            </View>


            {errorMessage && stage === "selectPeriod" && (
              <Text style={styles.errorText}>{errorMessage}</Text>
            )}
          </View>
        </>
      )}

      {stage == "selectBerth" &&
        // Stage to select a berth from the list provided
        <View style={styles.stageContainer}> {/* Added style */}
          <Text>Click a berth to book it</Text>
          <MapView markers={berths} mapImage="5173/assets/Yorvick.png"
            north={53.9700} south={53.9400} west={-1.1000} east={-1.0550}
            onPress={selectBerth} />

            {/* VVVV ADD ERROR MESSAGE DISPLAY VVVV */}
    {errorMessage && stage === "selectBerth" && (
      <Text style={styles.errorText}>{errorMessage}</Text>
    )}
    {/* ^^^^ END OF ERROR MESSAGE DISPLAY ^^^^ */}

    {/* VVVV ADD NAVIGATION BUTTON VVVV */}
    <View style={styles.stackedButtonContainer}> 
      <Pressable
        style={[styles.actionButton, {backgroundColor: '#003366', marginTop: 20}]} // blue button
        onPress={() => {
          setErrorMessage(null); // Clear any error messages
          setBerths([]);         // Clear the currently shown berths
          setStage("selectPeriod"); // Go back to the date selection screen
        }}
      >
        <Text style={styles.actionButtonText}>Back</Text>
      </Pressable>
    </View>
    {/* ^^^^ END OF NAVIGATION BUTTON ^^^^ */}
  </View>
}

      {stage == "viewPermit" &&
        // Stage to view a permit that has been created by the API.
        <View>
          {// This code displays a list of permits, that is it works like a for each loop, creating a view for each permit.
            permit.map((permit: BerthingPermit, index: number) => (
              <View key={index}>
                <PermitView permit={permit} />
              </View>
            ))}
          <Button title="Book another" onPress={() => setStage("selectPeriod")} />
        </View>
      }

      {/* Added stage to view permit history */}
      {stage === "viewPermitHistory" && (
        <View style={styles.stageContainer}>
          <Text style={styles.mainTitle}>Your Permit History</Text>
          {permitHistory && permitHistory.length > 0 ? (
            permitHistory.map((histPermit: BerthingPermit, index: number) => (
              <PermitView key={index} permit={histPermit} />
            ))
          ) : (
            // This message might be briefly shown before history loads or if an alert was already shown
            <Text style={styles.label}>You have no permits in your history, or an error occurred.</Text>
          )}
          <View style={styles.stackedButtonContainer}>
            <Pressable
              style={styles.actionButton}
              onPress={() => {
                setPermitHistory([]); // Clear history state when going back
                setStage("selectPeriod"); // Go back to booking screen
              }}
            >
              <Text style={styles.actionButtonText}>Back to Booking</Text>
            </Pressable>
          </View>
          {errorMessage && stage === "viewPermitHistory" && (
            <Text style={styles.errorText}>{errorMessage}</Text>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};



/**const styles = StyleSheet.create({
  textInput: {
    borderWidth: 1,
    borderColor: 'grey',
  }
});
*/

// Styles for the app:
const styles = StyleSheet.create({
  // --- Styles for the DateTimePicker label ---
  dateTimePickerLabel: {
    fontSize: 18,
    fontWeight: '500',   
    color: '#000000',     // Text color
    textAlign: 'center',  // <<<< Centers the text within the box

    // --- Styles for the "thin rounded box" ---
    borderWidth: 1,             // Thin border
    borderColor: '#cccccc',     // Light grey border
    borderRadius: 8,            // Rounded corners
    paddingVertical: 10,        // Vertical padding inside the box
    paddingHorizontal: 15,      // Horizontal padding inside the box
    backgroundColor: '#FFFFFF', // Very light background for the box (optional, or 'transparent')

    // --- Sizing and spacing for the label's box ---
    width: '100%',               // Make the label box 90% of its parent's width
    marginBottom: 10,           // Space below this label box, before the DateTimePicker
    // marginTop: 20,           // You might add marginTop if needed, like for the second label
  },

  // ... your other styles (errorText, etc.)
  container: {
    flex: 1, // Makes SafeAreaView take up the full screen height
    alignItems: 'center', // Centers its children horizontally if they don't have full width
    // paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 20, // Handles Android status bar, or just general padding
    paddingTop: 20, // Simpler general padding from the top
    backgroundColor: '#f5f5f5', // Optional: a light background for the whole screen
  },
  mainTitle: {
    fontSize: 22,             // font size
    fontWeight: 'bold',
    color: '#FFFFFF',         // A nice dark color for the text
    textAlign: 'center',      // Centers the text within its own <Text> boundary

    // --- Styles for the "box" around the text ---
    borderWidth: 2,             // Thickness of the border
    borderColor: '#5a4e03',     // Color of the border (a nice blue)
    borderRadius: 10,           // Makes the corners of the box rounded
    paddingVertical: 10,        // Vertical space inside the box (between text and border)
    paddingHorizontal: 15,      // Horizontal space inside the box
    backgroundColor: '#9b870c', // Light background color for the box itself

    // --- Sizing and spacing for the title box ---
    width: '97%',               // Makes the title box take 90% of the screen width
    marginBottom: 25,           // Adds some space below the title box
    // Note: `alignSelf: 'center'` is not needed here because the parent `styles.container`
    // with `alignItems: 'center'` will center this 90%-width box.
  },
  // Added for the stage container
  stageContainer: {
    padding: 20,
    alignItems: 'center', // Centers TextInput and button container
    width: '100%', // Full width of the screen
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: 'grey',
    padding: 10,
    marginBottom: 20, // Added more space below input
    width: '100%',
    fontSize: 16,
    borderRadius: 8, // Rounded corners for the input
  },
  stackedButtonContainer: {
    width: '100%', // Match TextInput width, or choose a specific width
    // Buttons will stack vertically by default as children of this View
  },
  actionButton: {
    backgroundColor: '#003366', // A standard blue color, change as you like
    paddingVertical: 12,        // Vertical padding inside button
    paddingHorizontal: 20,      // Horizontal padding inside button
    borderRadius: 8,            // This makes the corners slightly rounded
    alignItems: 'center',       // Centers the text inside the button
    justifyContent: 'center',   // Centers the text vertically too
    width: '100%',              // Makes button take full width of stackedButtonContainer
    marginBottom: 12,           // Space between stacked buttons
    minHeight: 48,              // Ensure a good minimum height for tapability
  },
  actionButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    marginTop: 10, // Space above error message
    textAlign: 'center',
  }
});

export default App;
