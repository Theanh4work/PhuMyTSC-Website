"use client";

import { useRef, useState } from "react";
import type { MouseEvent } from "react";
import type { Personnel, PersonnelGroup } from "@/data/personnel";
import { PersonnelCard } from "@/components/personnel-card";
import { PersonnelProfileDialog } from "@/components/personnel-profile-dialog";

export function PersonnelGroupSection({ id, title, englishTitle, description, groupId, people, featured = false }: {
  id: string;
  title: string;
  englishTitle: string;
  description: string;
  groupId: PersonnelGroup;
  people: Personnel[];
  featured?: boolean;
}) {
  const [selectedPerson, setSelectedPerson] = useState<Personnel | null>(null);
  const returnFocusRef = useRef<HTMLElement | SVGElement | null>(null);
  const groupClass = `personnel-grid personnel-grid-${groupId}`;

  function openProfile(person: Personnel, event: MouseEvent<HTMLButtonElement>) {
    returnFocusRef.current = event.currentTarget;
    setSelectedPerson(person);
  }

  return <section className={`team-people-section${featured ? " is-featured" : ""}`} id={id}>
    <div className="container">
      <div className="team-section-heading">
        <div><p className="eyebrow">{englishTitle}</p><h2>{title}</h2></div>
        <p>{description}</p>
      </div>
      <div className={groupClass}>
        {people.filter((person) => person.isPublished).map((person) => <PersonnelCard key={person.id} person={person} featured={featured} onOpen={(event) => openProfile(person, event)} />)}
      </div>
    </div>
    <PersonnelProfileDialog person={selectedPerson} onClose={() => setSelectedPerson(null)} returnFocusRef={returnFocusRef} />
  </section>;
}
