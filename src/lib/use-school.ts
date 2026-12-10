"use client";
import { useEffect, useState } from "react";
import { api, type School } from "./api";
export function useSchool() {
  const [school, setSchool] = useState<School | null>(null);
  useEffect(() => {
    let active = true;
    api<School>("/api/school")
      .then((value) => {
        if (active) setSchool(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return school;
}
