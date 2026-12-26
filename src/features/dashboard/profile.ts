import { z } from "zod";

import { isProfilePhoto, roles } from "@/lib/identity";

export const profileFields = {
  name: z
    .string()
    .trim()
    .min(1, "Enter your full name.")
    .max(100, "Use up to 100 characters."),
  image: z
    .string()
    .trim()
    .refine(
      (value) => !value || isProfilePhoto(value),
      "Enter a valid photo URL beginning with http or https.",
    ),
  phone: z
    .string()
    .trim()
    .refine((value) => {
      if (!value) return true;
      const digits = value.replace(/\D/g, "").length;
      return (
        value.length <= 32 &&
        digits >= 7 &&
        digits <= 15 &&
        /^\+?[0-9][0-9 ()-]*[0-9]$/.test(value)
      );
    }, "Enter a phone number with 7 to 15 digits."),
  address: z.string().trim().max(300, "Use up to 300 characters."),
};

export const profileForm = z.object(profileFields);

export const profileUpdate = z
  .strictObject({
    ...profileFields,
    image: profileFields.image.transform((value) => value || null).nullable(),
  })
  .partial();

export const accountProfile = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  image: z.string().nullable(),
  role: z.enum(roles),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export type AccountProfile = z.infer<typeof accountProfile>;
export type ProfileFields = z.infer<typeof profileForm>;
