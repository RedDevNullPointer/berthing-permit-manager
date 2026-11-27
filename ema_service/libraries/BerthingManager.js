"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BerthingManager = void 0;
/**
 * The berthing manager. This class is used to manage the berthing permits.
 *
 * Changes:
 * 17/10/24 Intial version, Autumn Thomson
 *
 * @export
 * @class BerthingManager
 * @param permits  the permits that have been issued
 *
 */
var BerthingManager = /** @class */ (function () {
    function BerthingManager() {
        this.permits = [];
    }
    /**
     * returns a permit by ticket
     *
     * @param ticket the ticket identifying the permit
     * @returns the permit with the given ticket
     */
    BerthingManager.prototype.getPermitByTicket = function (ticket) {
        return this.permits.find(function (permit) { return permit.ticket === ticket; });
    };
    /**
     * returns all the permits for a captain
     *
     * @param booker the captain who booked the permits
     * @returns all the permits for the captain
     */
    BerthingManager.prototype.getPermitsForCaptain = function (booker) {
        return this.permits.filter(function (permit) { return permit.booker === booker; });
    };
    /**
     * Adds a permit to the list of permits. The permit is only added if the berth is available.
     *
     * @param permit  the permit to add
     * @returns true if the permit was added, false otherwise
     */
    BerthingManager.prototype.addPermit = function (permit) {
        if (this.isBerthAvailable(permit.startTime, permit.stopTime, permit.location)) {
            this.permits.push(permit);
            console.log("Permit added successfully.");
            return true;
        }
        else {
            console.log("The berth is not available at the requested time.");
            return false;
        }
    };
    /**
     * Checks if a berth is available between the start and stop times
     *
     * @param startTime the start time of the permit
     * @param stopTime  the stop time of the permit
     * @param location  the location of the permit
     * @returns true if the berth is available, false otherwise
     */
    BerthingManager.prototype.isBerthAvailable = function (startTime, stopTime, location) {
        /**
         * In the following code 'some' acts as a for each loop, to check each permit in turn to see
         * if it overlaps with the requested time. If any permit matches the criteria, the function returns false,
         * otherwise it returns true.
         *
         * The first line checks to ensure that the permit is at the same location as the requested berth.
         * The second line checks to ensure that the start and stop times are defined - this is a basic error check.
         *      that is if either time is missing, the permit is invalid.
         * The next three lines check to see if the requested time overlaps with the permit time.
         *      1. If the start time is between the permit start and stop time
         *      2. If the stop time is between the permit start and stop time
         *      3. If the requested time completely overlaps the permit time
         */
        return !this.permits.some(function (permit) {
            return permit.location.name === location.name &&
                permit.stopTime !== undefined && permit.startTime !== undefined && // Make sure start and stop are defined!
                ((startTime >= permit.startTime && startTime < permit.stopTime) ||
                    (stopTime > permit.startTime && stopTime <= permit.stopTime) ||
                    (startTime <= permit.startTime && stopTime >= permit.stopTime));
        });
    };
    /**
     * Finds the available berths between the start and stop times.
     *
     * @param startTime  the start time
     * @param stopTime   the stop time
     * @param locations  the locations to check
     * @returns     the available berths
     */
    BerthingManager.prototype.findAvailableBerths = function (startTime, stopTime, locations) {
        var _this = this;
        // Check that there is a start and stop time
        if (stopTime == undefined || startTime == undefined) {
            console.log("Period not defined");
            return [];
        }
        else {
            /**
             * Filter creates a list of the locations, that do not have a berth booked at the requested time.
             * Think of this as a for each look, that goes though each location in turn, and checks if the berth is available.
             * If it is the location is added to the list, if not it is not added.
             * This list is then returned.
             */
            return locations.filter(function (location) { return _this.isBerthAvailable(startTime, stopTime, location); });
        }
    };
    return BerthingManager;
}());
exports.BerthingManager = BerthingManager;
