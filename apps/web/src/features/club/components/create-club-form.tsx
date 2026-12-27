"use client";

import { unstable_rethrow as rethrow, useSearchParams } from "next/navigation";
import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { ReactNode } from "react";

import { createClub } from "@/features/club/club-actions";
import type { CourseNamesValues } from "@/features/club/club-schemas";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

import { ClubNameStep } from "./club-name-step";
import { CourseNamesStep } from "./course-names-step";

const STEP_PARAM = "step";
const COURSE_NAMES_STEP = "course-names";

const DATE_FORMAT = new Intl.DateTimeFormat();

const openCourseNames = () => {
  window.history.pushState(null, "", `?${STEP_PARAM}=${COURSE_NAMES_STEP}`);
};

const goBack = () => {
  window.history.back();
};

/**
 * Asks one question at a time. The step is in the URL, so the browser's back
 * button works. A step opened without the answers before it, such as after a
 * refresh, shows the first one and drops the step from the URL.
 *
 * The club's ID is made once and kept for another try, so a club that was saved
 * before the connection dropped isn't added twice.
 */
export const CreateClubForm = ({ leaveButton }: { leaveButton: ReactNode }) => {
  const requestedStep = useSearchParams().get(STEP_PARAM);
  const [isPending, startTransition] = useTransition();
  const [visit, setVisit] = useState(0);
  const [clubName, setClubName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const clubId = useRef<string | null>(null);

  const isNamingCourses =
    requestedStep === COURSE_NAMES_STEP && clubName !== "";

  const hasStaleStep = !isNamingCourses && requestedStep !== null;

  useEffect(() => {
    if (hasStaleStep) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, [hasStaleStep]);

  useLayoutEffect(
    () => () => {
      clubId.current = null;
      setVisit((current) => current + 1);
      setClubName("");
      setError(null);
    },
    []
  );

  const finish = ({ courses }: CourseNamesValues) => {
    const { timeZone: timezone } = DATE_FORMAT.resolvedOptions();
    setError(null);

    clubId.current ??= crypto.randomUUID();
    const newClubId = clubId.current;

    startTransition(async () => {
      try {
        const result = await createClub({
          courses,
          timezone,
          clubId: newClubId,
          name: clubName,
        });

        setError(result.error);
      } catch (caughtError) {
        rethrow(caughtError);
        setError(GENERIC_ERROR);
      }
    });
  };

  return (
    <Fragment key={visit}>
      <ClubNameStep
        isCurrent={!isNamingCourses}
        onContinue={({ name }) => {
          setClubName(name);
          openCourseNames();
        }}
      >
        {leaveButton}
      </ClubNameStep>
      <CourseNamesStep
        clubName={clubName}
        error={error}
        isCurrent={isNamingCourses}
        isPending={isPending}
        onBack={goBack}
        onContinue={finish}
      />
    </Fragment>
  );
};
