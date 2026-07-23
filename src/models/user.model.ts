import type {ObjectId} from "mongodb";

export interface IUser{
    _id?: ObjectId;
    name: string;
    email: string;
    phone: string;
    role: 'PASSENGER' | 'DRIVER';
    rating: number;
    createdAt: Date;
}