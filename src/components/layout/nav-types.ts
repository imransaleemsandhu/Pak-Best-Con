export interface NavDepartment {
  slug: string;
  name: string;
  description: string;
  imagePath: string | null;
  children: { slug: string; name: string }[];
}

export interface NavDivision {
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  accentColor: string;
}

export interface NavData {
  departments: NavDepartment[];
  divisions: NavDivision[];
}
