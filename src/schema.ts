import * as v from "valibot";

const dataSchema = v.object({
  heartRate: v.number(),
  spo2: v.number(),
  fingerDetected: v.boolean(),
  motionDetected: v.boolean(),
  motionCount: v.number(),
  criticalAlert: v.boolean(),
  lastAlert: v.string(),
  uptime: v.number(),
});

export { dataSchema };
