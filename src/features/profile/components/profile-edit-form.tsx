"use client";

import { unstable_rethrow } from "next/navigation";
import { startTransition, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { ChoiceList, FieldGroup } from "@/shared/ui/choice-group";
import { Dialog } from "@/shared/ui/dialog";
import { InputField } from "@/shared/ui/input-field";
import { NumberChip } from "@/shared/ui/number-chip";
import {
  EQUIPMENT_OPTIONS,
  EXPERIENCE_OPTIONS,
  FOCUS_OPTIONS,
  GOAL_OPTIONS,
  MAIN_FOCUS_OPTIONS,
  SESSION_COUNTS,
} from "@/shared/ui/profile-options";

import { previewProfileEditAction, saveProfileEditAction } from "../actions";
import type { ProfileAnswers } from "../answers";

// «Rediger profil» (Story 2.6, FR3, UX-DR26): the onboarding questions for the chosen focus on one
// page, with the same controls. «Lagre endringer» shows the plan's before → after lines in a
// confirmation dialog (UX-DR13); «Bekreft» saves and goes to Uke, «Avbryt» changes nothing.
// The server validates everything again.

type Focus = "strength" | "running";

type Answers = {
  focus: Focus;
  mainFocus?: string;
  experience?: string;
  goal?: string;
  longestRun: string;
  sessionsPerWeek: number;
  equipment?: string;
};

const CONFIRM_TEXT = "Planen for resten av uka lages på nytt. Loggede økter beholdes.";
const UNEXPECTED = "Vi fikk ikke lagret endringen. Prøv igjen om litt.";

function fromProfile(answers: ProfileAnswers): Answers {
  return answers.focus === "strength"
    ? { ...answers, longestRun: "" }
    : {
        focus: "running",
        goal: answers.goal,
        longestRun: answers.longestRun,
        sessionsPerWeek: answers.sessionsPerWeek,
      };
}

function payload(answers: Answers) {
  return answers.focus === "running"
    ? {
        focus: "running",
        goal: answers.goal,
        longestRun: answers.longestRun,
        sessionsPerWeek: answers.sessionsPerWeek,
      }
    : {
        focus: "strength",
        mainFocus: answers.mainFocus,
        experience: answers.experience,
        sessionsPerWeek: answers.sessionsPerWeek,
        equipment: answers.equipment,
      };
}

export function ProfileEditForm({ initial }: { initial: ProfileAnswers }) {
  const [answers, setAnswers] = useState<Answers>(() => fromProfile(initial));
  const [error, setError] = useState<string | null>(null);
  const [longestRunError, setLongestRunError] = useState<string | undefined>();
  const [preview, setPreview] = useState<{ base: string; lines: string[] } | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  function update(patch: Partial<Answers>) {
    setAnswers((current) => ({ ...current, ...patch }));
    setError(null);
    setLongestRunError(undefined);
  }

  function chooseFocus(focus: Focus) {
    // A new focus drops the answers that belong to the other one; the session count stays.
    if (focus === answers.focus) return;
    setAnswers({ focus, longestRun: "", sessionsPerWeek: answers.sessionsPerWeek });
    setError(null);
    setLongestRunError(undefined);
  }

  function showError(result: {
    message: string;
    fieldErrors?: Record<string, string | undefined>;
  }) {
    if (result.fieldErrors?.longestRun) setLongestRunError(result.fieldErrors.longestRun);
    else setError(result.message);
  }

  /** Runs one request at a time, so a second press does nothing while the first runs (NFR9). */
  function run(task: () => Promise<void>) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    startTransition(async () => {
      try {
        await task();
      } catch (caught) {
        // The redirect to Uke is how a confirmed change ends; hand it to Next.
        unstable_rethrow(caught);
        setPreview(null);
        setError(UNEXPECTED);
      } finally {
        pendingRef.current = false;
        setPending(false);
      }
    });
  }

  function save() {
    run(async () => {
      const result = await previewProfileEditAction(payload(answers));
      if (result.ok) setPreview(result.data);
      else showError(result);
    });
  }

  function confirm() {
    const base = preview?.base;
    run(async () => {
      // On success the action redirects to Uke and never returns here.
      const result = await saveProfileEditAction(payload(answers), base);
      if (result && !result.ok) {
        setPreview(null);
        showError(result);
      }
    });
  }

  return (
    <div className="flex flex-1 flex-col gap-gap-card">
      <FieldGroup legend="Fokus">
        <ChoiceList
          name="focus"
          options={FOCUS_OPTIONS}
          value={answers.focus}
          onChange={(focus) => chooseFocus(focus as Focus)}
        />
      </FieldGroup>

      {answers.focus === "strength" ? (
        <>
          <FieldGroup legend="Hovedfokus">
            <ChoiceList
              name="mainFocus"
              options={MAIN_FOCUS_OPTIONS}
              value={answers.mainFocus}
              onChange={(mainFocus) => update({ mainFocus })}
            />
          </FieldGroup>
          <FieldGroup legend="Erfaring">
            <ChoiceList
              name="experience"
              options={EXPERIENCE_OPTIONS}
              value={answers.experience}
              onChange={(experience) => update({ experience })}
            />
          </FieldGroup>
        </>
      ) : (
        <>
          <FieldGroup legend="Løpemål">
            <ChoiceList
              name="goal"
              options={GOAL_OPTIONS}
              value={answers.goal}
              onChange={(goal) => update({ goal })}
            />
          </FieldGroup>
          <InputField
            name="longestRun"
            label="Lengste løpetur så langt (km)"
            inputMode="decimal"
            autoComplete="off"
            value={answers.longestRun}
            onChange={(event) => update({ longestRun: event.target.value })}
            error={longestRunError}
          />
        </>
      )}

      <FieldGroup legend="Antall økter i uka">
        <div className="flex flex-wrap gap-3">
          {SESSION_COUNTS.map((count) => (
            <NumberChip
              key={count}
              name="sessionsPerWeek"
              value={String(count)}
              checked={answers.sessionsPerWeek === count}
              onChange={() => update({ sessionsPerWeek: count })}
            >
              {count}
            </NumberChip>
          ))}
        </div>
      </FieldGroup>

      {answers.focus === "strength" ? (
        <FieldGroup legend="Treningssted">
          <ChoiceList
            name="equipment"
            options={EQUIPMENT_OPTIONS}
            value={answers.equipment}
            onChange={(equipment) => update({ equipment })}
          />
        </FieldGroup>
      ) : null}

      <p role="alert" className="text-label text-error empty:hidden">
        {error}
      </p>
      <div className="flex-1" />
      <Button variant="primary" pending={pending} onClick={save}>
        Lagre endringer
      </Button>

      <Dialog
        open={preview !== null}
        // While «Bekreft» runs the change can no longer be cancelled, so the dialog stays open.
        onClose={() => {
          if (!pendingRef.current) setPreview(null);
        }}
        title="Endre profilen?"
        description={CONFIRM_TEXT}
      >
        <ul className="flex flex-col gap-1 text-body text-text" aria-label="Endringer i planen">
          {preview?.lines.map((line) => (
            <li key={line} className="[overflow-wrap:anywhere]">
              {line}
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-3">
          <Button variant="secondary" disabled={pending} onClick={() => setPreview(null)}>
            Avbryt
          </Button>
          <Button variant="primary" pending={pending} onClick={confirm}>
            Bekreft
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
