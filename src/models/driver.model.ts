import type {ObjectId} from "mongodb";

export interface IDriver{
    _id?: ObjectId;
    userId: ObjectId;
    vehicleType: 'CAR' | 'TUK' | 'BIKE';
    vehicleNumber: string;
    isAvailable: boolean;
    activeRideIds: Object[];
    preferredZones: string[];
    rating: number;
}