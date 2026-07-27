import { Collection, Db, ObjectId, type Filter, type Document } from 'mongodb';
import type { IDriver } from "../models/driver.model.js";
import type { IRide } from "../models/ride.model.js";

export class RiderRepository {
    private db: Db;
    private ridesCollection: Collection<IRide>;
    private driversCollection: Collection<IDriver>;

    constructor(db: Db) {
        this.db = db;
        this.ridesCollection = this.db.collection<IRide>("rides");
        this.driversCollection = this.db.collection<IDriver>("drivers");
    }

    public async initializeSchemaAndIndexes(): Promise<void> {
        const existingCollections = await this.db.listCollections({ name: 'drivers' }).toArray();

        if (existingCollections.length === 0) {
            await this.db.createCollection('drivers', {
                validator: {
                    $jsonSchema: {
                        bsonType: 'object',
                        required: ['userId', 'vehicleType', 'vehicleNumber', 'isAvailable', 'activeRideIds', 'preferredZones', 'rating'],
                        properties: {
                            userId: {
                                bsonType: 'objectId',
                                description: 'userId must be a valid ObjectId and is required.'
                            },
                            vehicleType: {
                                enum: ['CAR', 'TUK', 'BIKE'],
                                description: 'vehicleType must be CAR, TUK, or BIKE and is required.'
                            },
                            vehicleNumber: {
                                bsonType: 'string',
                                description: 'vehicleNumber must be a string and is required.'
                            },
                            isAvailable: {
                                bsonType: 'bool',
                                description: 'isAvailable must be a boolean and is required.'
                            },
                            activeRideIds: {
                                bsonType: 'array',
                                items: {
                                    bsonType: 'objectId'
                                },
                                description: 'activeRideIds must be an array of ObjectIds'
                            },
                            preferredZones: {
                                bsonType: 'array',
                                items: {
                                    bsonType: 'string'
                                },
                                description: 'preferredZones must be an array of strings'
                            },
                            rating: {
                                bsonType: ['double', 'int'],
                                minimum: 0,
                                maximum: 5,
                                description: 'rating must be a number between 0 and 5'
                            }
                        }
                    }
                }
            });
        }

        await this.driversCollection.createIndex(
            { isAvailable: 1, vehicleType: 1, preferredZones: 1, rating: -1 },
            { name: 'idx_available_vehicle' }
        );
    }

    public async createDriver(driverData: Omit<IDriver, '_id'>): Promise<IDriver> {
        const result = await this.driversCollection.insertOne(driverData as IDriver);
        return { _id: result.insertedId, ...driverData };
    }

    public async addPreferredZone(driverId: ObjectId, zone: string): Promise<boolean> {
        const result = await this.driversCollection.updateOne(
            { _id: driverId },
            { $addToSet: { preferredZones: zone } }
        );
        return result.modifiedCount > 0;
    }

    public async addActiveRide(driverId: ObjectId, rideId: ObjectId): Promise<boolean> {
        const result = await this.driversCollection.updateOne(
            { _id: driverId },
            { $addToSet: { activeRideIds: rideId } }
        );
        return result.modifiedCount > 0;
    }

    public async removeActiveRide(driverId: ObjectId, rideId: ObjectId): Promise<boolean> {
        const result = await this.driversCollection.updateOne(
            { _id: driverId },
            { $pull: { activeRideIds: rideId } }
        );
        return result.modifiedCount > 0;
    }

    public async findById(driverId: ObjectId): Promise<IDriver | null> {
        return await this.driversCollection.findOne({ _id: driverId });
    }

    public async findAvailableDriversForRide(
        vehicleType: 'CAR' | 'TUK' | 'BIKE',
        zone: string,
        minRating: number = 4.0
    ): Promise<IDriver[]> {
        const filter: Filter<IDriver> = {
            isAvailable: true,
            vehicleType: vehicleType,
            preferredZones: zone,
            rating: { $gte: minRating }
        };

        return await this.driversCollection
            .find(filter)
            .sort({ rating: -1 })
            .limit(10)
            .toArray();
    }

    public async getSearchExecutionState(
        vehicleType: 'CAR' | 'TUK' | 'BIKE',
        zone: string,
        minRating: number = 4.0
    ): Promise<Document> {
        const filter: Filter<IDriver> = {
            isAvailable: true,
            vehicleType: vehicleType,
            preferredZones: zone,
            rating: { $gte: minRating }
        };

        return await this.driversCollection
            .find(filter)
            .sort({ rating: -1 })
            .limit(10)
            .explain('executionStats');
    }

    public async getDriverPerformanceAnalytics(): Promise<Document[]> {
        const pipeline = [
            {
                $match: {
                    status: 'COMPLETED'
                }
            },
            {
                $group: {
                    _id: '$driverId',
                    totalEarnings: { $sum: '$fare' },
                    totalCompletedRides: { $sum: 1 }
                }
            },
            {
                $lookup: {
                    from: 'drivers',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'driverDetails'
                }
            },
            {
                $unwind: '$driverDetails'
            },
            {
                $project: {
                    _id: 0,
                    driverId: '$_id',
                    driverName: '$driverDetails.name',
                    totalEarnings: { $round: ['$totalEarnings', 2] },
                    totalCompletedRides: 1,
                    avgRating: '$driverDetails.rating'
                }
            },
            {
                $sort: {
                    totalEarnings: -1
                }
            }
        ];

        return await this.ridesCollection.aggregate(pipeline).toArray();
    }
}