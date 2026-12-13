import mongoose, { Model, Schema } from "mongoose";

export interface IGuru {
  userId?: string;
  nama: string;
  nip: string;
  email: string;
  noTelepon: string;
  mataPelajaran: string;
  aktif: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

const GuruSchema = new Schema<IGuru>(
  {
    userId: {
      type: String,
      trim: true,
      default: "",
    },

    nama: {
      type: String,
      required: true,
      trim: true,
    },

    nip: {
      type: String,
      trim: true,
      default: "-",
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    noTelepon: {
      type: String,
      trim: true,
      default: "-",
    },

    mataPelajaran: {
      type: String,
      required: true,
      trim: true,
    },

    aktif: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Guru: Model<IGuru> =
  mongoose.models.Guru ||
  mongoose.model<IGuru>("Guru", GuruSchema);

export default Guru;