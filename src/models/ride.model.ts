import type {ObjectId} from "mongodb";

export type RideStatus = 'REQUESTED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface IRide{
    _id?: ObjectId;
    passengerId: ObjectId;
    driverId?: ObjectId;
    pickupAddress: string;
    dropOffAddress: string;
    fare: number;
    status: RideStatus;
    requestedAt: Date;
    completedAt: Date;
}