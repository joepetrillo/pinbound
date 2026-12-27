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
import type {
  CourseCount,
  CourseNamesValues,
} from "@/features/club/club-schemas";
import { GENERIC_ERROR } from "@/features/user/user-schemas";

import { ClubNameStep } from "./club-name-step";
import { CourseCountStep } from "./course-count-step";
import { CourseNamesStep } from "./course-names-step";

const STEP_PARAM = "step";
const COURSE_COUNT_STEP = "course-count";
const COURSE_NAMES_STEP = "course-names";

const DATE_FORMAT = new Intl.DateTimeFormat();

const openStep = (step: string) => {
  window.history.pushState(null, "", `?${STEP_PARAM}=${step}`);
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
  const [courseCount, setCourseCount] = useState<CourseCount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const clubId = useRef<string | null>(null);

  const isNamingCourses =
    requestedStep === COURSE_NAMES_STEP && courseCount === "several";

  const isCountingCourses =
    requestedStep === COURSE_COUNT_STEP && clubName !== "";

  const isNamingClub = !isCountingCourses && !isNamingCourses;
  const hasStaleStep = isNamingClub && requestedStep !== null;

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
      setCourseCount(null);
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

  const handleCourseCount = (count: CourseCount) => {
    setCourseCount(count);

    if (count === "one") {
      finish({ courses: [{ name: clubName }] });

      return;
    }

    setError(null);
    openStep(COURSE_NAMES_STEP);
  };

  return (
    <Fragment key={visit}>
      <ClubNameStep
        isCurrent={isNamingClub}
        onContinue={({ name }) => {
          setClubName(name);
          openStep(COURSE_COUNT_STEP);
        }}
      >
        {leaveButton}
      </ClubNameStep>
      <CourseCountStep
        clubName={clubName}
        error={error}
        isCurrent={isCountingCourses}
        isPending={isPending}
        onBack={goBack}
        onContinue={handleCourseCount}
      />
      <CourseNamesStep
        error={error}
        isCurrent={isNamingCourses}
        isPending={isPending}
        onBack={goBack}
        onContinue={finish}
      />
    </Fragment>
  );
};
