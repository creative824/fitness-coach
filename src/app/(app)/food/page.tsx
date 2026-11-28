import { redirect } from "next/navigation";

/** The food diary lives on the home screen ("יום האוכל שלי"); old links land there. */
export default function FoodPage() {
  redirect("/today");
}
