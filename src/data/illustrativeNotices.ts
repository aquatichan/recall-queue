/**
 * ILLUSTRATIVE DEMO RECORDS — not real recall notices.
 *
 * The workspace contains no row-level recall data. These 12 records exist only
 * to show how a ranked notice, its why-flagged explanation, and its review state
 * work. Product categories are generic; nothing here names a real manufacturer,
 * device, lot, date, or patient. Every surface that renders these records must
 * keep the "Illustrative" label visible.
 */

export interface NoticeSignal {
  /** Exact substring of `summary` that is highlighted. */
  phrase: string;
  /** Plain-language reason this phrase counts toward the word-count signal. */
  explanation: string;
}

export interface IllustrativeNotice {
  id: string;
  category: string;
  classLabel: 'Class I' | 'Class II';
  /** Illustrative days between the queue flag and FDA's grade. */
  daysBeforeGrade: number;
  /** Illustrative position in the incoming morning tray (1–12, arrival order). */
  arrivalPosition: number;
  /** Illustrative notice-reader score, 0–100. */
  readerScore: number;
  /** Illustrative share of past recalls in this product type that were Class I, 0–100. */
  pastRate: number;
  /** Illustrative notice summary written for the demo. */
  summary: string;
  signals: NoticeSignal[];
  readerNote: string;
  uncertainty: string;
  nextStep: string;
}

/** Word-count score reaches 100 at this many highlighted warning phrases. */
export const COUNT_CAP = 4;

/** Illustrative demo weights. These order the demo queue only. */
export const BLEND_WEIGHTS = {
  reader: 0.45,
  count: 0.25,
  past: 0.30,
} as const;

export const ILLUSTRATIVE_NOTICES: readonly IllustrativeNotice[] = [
  {
    id: 'DEMO-01',
    category: 'Syringe pumps',
    classLabel: 'Class II',
    daysBeforeGrade: 33,
    arrivalPosition: 3,
    readerScore: 54,
    pastRate: 18,
    summary:
      'Illustrative demo notice. The battery may fail without warning during transport, which may cause a delay in treatment. Affected units may still be in use on wards until the serial list is checked.',
    signals: [
      {
        phrase: 'battery may fail without warning',
        explanation: '“fail” and “without warning” are counted failure terms.',
      },
      {
        phrase: 'may cause a delay in treatment',
        explanation: '“may cause” and “delay in treatment” are counted outcome terms.',
      },
      {
        phrase: 'may still be in use',
        explanation: '“in use” is counted because a device still in service needs a same-day check.',
      },
    ],
    readerNote:
      'The reader scored this as a moderate risk: a dead pump during transport can delay care, but a spare pump is usually within reach.',
    uncertainty:
      'This is not expected to be Class I: the notice describes a delay, not a direct injury, and a workaround exists.',
    nextStep:
      'Verify inventory: check whether affected serials are on transport carts. Swap them and tell the charge nurse.',
  },
  {
    id: 'DEMO-02',
    category: 'Patient monitors',
    classLabel: 'Class II',
    daysBeforeGrade: 35,
    arrivalPosition: 10,
    readerScore: 64,
    pastRate: 22,
    summary:
      'Illustrative demo notice. The display may freeze while vital signs are being monitored, and the alarm may fail to sound. Stop using affected units until the software patch is installed.',
    signals: [
      {
        phrase: 'may freeze while vital signs are being monitored',
        explanation: '“freeze while … monitored” is a counted failure term tied to active patient monitoring.',
      },
      {
        phrase: 'alarm may fail to sound',
        explanation: '“alarm” and “fail to sound” are counted terms for a missed alarm.',
      },
      {
        phrase: 'Stop using affected units until the software patch is installed',
        explanation: '“stop using” is counted because the notice removes the device from service until a fix.',
      },
    ],
    readerNote:
      'The reader scored this high-moderate: a frozen display plus a silent alarm removes two safeguards at the same time.',
    uncertainty:
      'Class II is still more likely than Class I here: the notice states no injury, and the patch is available.',
    nextStep:
      'Contact clinical engineering: confirm which monitors are on the affected software version and schedule the patch.',
  },
  {
    id: 'DEMO-03',
    category: 'Surgical staplers',
    classLabel: 'Class II',
    daysBeforeGrade: 21,
    arrivalPosition: 1,
    readerScore: 46,
    pastRate: 12,
    summary:
      'Illustrative demo notice. The staple line may not close fully, which may lead to a longer procedure. Check the lot code on each carton before use.',
    signals: [
      {
        phrase: 'staple line may not close fully',
        explanation: '“may not close fully” is a counted failure term.',
      },
      {
        phrase: 'may lead to a longer procedure',
        explanation: '“may lead to” is a counted outcome term.',
      },
    ],
    readerNote:
      'The reader scored this moderate: the notice describes a device failure during surgery, but the stated result is a longer procedure.',
    uncertainty:
      'Could be Class I if a staple-line failure needs a second operation; this notice does not say that.',
    nextStep:
      'Verify inventory: pull affected lot codes from the OR supply room and tell the surgical lead.',
  },
  {
    id: 'DEMO-04',
    category: 'Infusion pumps',
    classLabel: 'Class I',
    daysBeforeGrade: 41,
    arrivalPosition: 7,
    readerScore: 88,
    pastRate: 34,
    summary:
      'Illustrative demo notice. The pump software may deliver a dose faster than the rate set, which may cause serious injury or death. Units already in use should stop being used until the software update is applied.',
    signals: [
      {
        phrase: 'may deliver a dose faster than the rate set',
        explanation: '“dose faster than the rate set” is a counted failure term for an infusion error.',
      },
      {
        phrase: 'may cause serious injury or death',
        explanation: '“serious injury” and “death” are counted outcome terms.',
      },
      {
        phrase: 'stop being used until the software update is applied',
        explanation: '“stop being used” is counted because the notice takes the device out of service.',
      },
    ],
    readerNote:
      'The reader scored this highest: a dosing error can reach a patient during active treatment, and the notice offers no workaround except removing the pump.',
    uncertainty:
      'Why this might not end as Class I: the error depends on the rate and drug involved, and the notice names no reported injuries.',
    nextStep:
      'Verify inventory now: find affected pumps in use, switch to a backup pump, and escalate to clinical engineering per hospital procedure.',
  },
  {
    id: 'DEMO-05',
    category: 'Wheelchairs',
    classLabel: 'Class II',
    daysBeforeGrade: 36,
    arrivalPosition: 12,
    readerScore: 44,
    pastRate: 16,
    summary:
      'Illustrative demo notice. The wheel lock may release without warning and a user may fall. Inspect the lock on affected chairs before the next use.',
    signals: [
      {
        phrase: 'wheel lock may release without warning',
        explanation: '“may release without warning” is a counted failure term.',
      },
      {
        phrase: 'a user may fall',
        explanation: '“may fall” is a counted injury term.',
      },
    ],
    readerNote:
      'The reader scored this moderate: a fall is a real risk, but the lock can be checked by hand and the notice gives a simple inspection step.',
    uncertainty:
      'Class I is possible if falls are frequent or severe; this notice gives no injury count.',
    nextStep:
      'Verify inventory: inspect the wheel locks on affected chairs in patient transport and tag any that fail the check.',
  },
  {
    id: 'DEMO-06',
    category: 'Blood glucose meters',
    classLabel: 'Class II',
    daysBeforeGrade: 18,
    arrivalPosition: 5,
    readerScore: 36,
    pastRate: 11,
    summary:
      'Illustrative demo notice. Readings may run low in cold storage areas, which may prompt extra testing. Recheck readings taken in cold rooms with a second meter.',
    signals: [
      {
        phrase: 'Readings may run low in cold storage areas',
        explanation: '“may run low” is a counted inaccurate-result term.',
      },
    ],
    readerNote:
      'The reader scored this lower: an inaccurate reading can lead to extra testing, but the notice gives a second-meter check as a workaround.',
    uncertainty:
      'Not likely Class I: the notice describes extra testing and no treatment error.',
    nextStep:
      'Contact the nursing unit: confirm whether meters are stored in cold rooms and share the second-meter check.',
  },
  {
    id: 'DEMO-07',
    category: 'Sterilizers',
    classLabel: 'Class II',
    daysBeforeGrade: 29,
    arrivalPosition: 9,
    readerScore: 56,
    pastRate: 19,
    summary:
      'Illustrative demo notice. A cycle may end early without a complete-sterilization signal, and instruments may be used before sterilization is confirmed. Quarantine loads from affected cycles.',
    signals: [
      {
        phrase: 'may end early without a complete-sterilization signal',
        explanation: '“end early without … signal” is a counted failure term.',
      },
      {
        phrase: 'instruments may be used before sterilization is confirmed',
        explanation: '“may be used before sterilization is confirmed” is a counted exposure term.',
      },
    ],
    readerNote:
      'The reader scored this high-moderate: instruments that skip sterilization can expose several patients before anyone notices.',
    uncertainty:
      'Class I depends on whether contaminated instruments actually reached patients; the notice does not say.',
    nextStep:
      'Escalate to sterile processing: hold the affected loads and review which trays were released.',
  },
  {
    id: 'DEMO-08',
    category: 'Endoscopes',
    classLabel: 'Class II',
    daysBeforeGrade: 31,
    arrivalPosition: 2,
    readerScore: 34,
    pastRate: 13,
    summary:
      'Illustrative demo notice. The cleaning instructions may be incomplete, and users may miss a step during reprocessing. Review the updated instructions before the next case.',
    signals: [
      {
        phrase: 'cleaning instructions may be incomplete',
        explanation: '“incomplete” is a counted instructions term.',
      },
      {
        phrase: 'may miss a step during reprocessing',
        explanation: '“miss a step during reprocessing” is a counted reprocessing term.',
      },
    ],
    readerNote:
      'The reader scored this lower: the notice is a labeling correction with an updated instruction sheet, and no failure is described.',
    uncertainty:
      'Class I is unlikely without a report of an improperly cleaned device reaching a patient.',
    nextStep:
      'Contact the endoscopy lead: replace the old instruction card with the updated version.',
  },
  {
    id: 'DEMO-09',
    category: 'Ventilators',
    classLabel: 'Class I',
    daysBeforeGrade: 27,
    arrivalPosition: 4,
    readerScore: 78,
    pastRate: 41,
    summary:
      'Illustrative demo notice. The alarm may fail to sound when airway pressure drops, which may cause serious injury or death. Remove affected ventilators from service until the alarm module is replaced.',
    signals: [
      {
        phrase: 'alarm may fail to sound when airway pressure drops',
        explanation: '“alarm may fail to sound” is a counted missed-alarm term.',
      },
      {
        phrase: 'may cause serious injury or death',
        explanation: '“serious injury” and “death” are counted outcome terms.',
      },
      {
        phrase: 'Remove affected ventilators from service',
        explanation: '“remove … from service” is counted because the notice takes the device out of use.',
      },
    ],
    readerNote:
      'The reader scored this high: a silent alarm on a ventilator can leave a patient without breathing support, and the fix is a hardware replacement.',
    uncertainty:
      'Why this might not end as Class I: the notice names no reported deaths, and the alarm failure needs a pressure drop to matter.',
    nextStep:
      'Verify inventory now: check ventilator alarm modules against the affected list, take any match out of service, and escalate to clinical engineering per hospital procedure.',
  },
  {
    id: 'DEMO-10',
    category: 'Defibrillators',
    classLabel: 'Class II',
    daysBeforeGrade: 24,
    arrivalPosition: 8,
    readerScore: 52,
    pastRate: 21,
    summary:
      'Illustrative demo notice. The daily self-test may report a false battery error, and the device may be taken out of service when it is still usable. Confirm the error with a manual battery check.',
    signals: [
      {
        phrase: 'may report a false battery error',
        explanation: '“false … error” is a counted false-alarm term.',
      },
      {
        phrase: 'may be taken out of service when it is still usable',
        explanation: '“taken out of service” is counted because units can be pulled from service.',
      },
    ],
    readerNote:
      'The reader scored this moderate: a false error removes working defibrillators from service, which matters most with a small fleet.',
    uncertainty:
      'Not likely Class I: the notice describes a false alarm, not a failure to deliver a shock.',
    nextStep:
      'Contact clinical engineering: run a manual battery check before removing any unit from service.',
  },
  {
    id: 'DEMO-11',
    category: 'Dialysis machines',
    classLabel: 'Class II',
    daysBeforeGrade: 38,
    arrivalPosition: 6,
    readerScore: 58,
    pastRate: 25,
    summary:
      'Illustrative demo notice. The conductivity sensor may drift during treatment and the machine may give an incorrect fluid reading. Units in use should be checked by a technician before the next shift.',
    signals: [
      {
        phrase: 'conductivity sensor may drift during treatment',
        explanation: '“may drift during treatment” is a counted sensing-failure term.',
      },
      {
        phrase: 'may give an incorrect fluid reading',
        explanation: '“incorrect … reading” is a counted accuracy term.',
      },
      {
        phrase: 'Units in use should be checked by a technician before the next shift',
        explanation: '“in use” is counted because devices in service need a check today.',
      },
    ],
    readerNote:
      'The reader scored this high-moderate: a drifting sensor can lead to an incorrect dialysis fluid mix, though the notice asks for a technician check rather than stopping use.',
    uncertainty:
      'Class I depends on how far the reading can drift and whether any patient was harmed; this notice does not say.',
    nextStep:
      'Contact clinical engineering: schedule technician checks for affected machines before the next shift.',
  },
  {
    id: 'DEMO-12',
    category: 'MRI systems',
    classLabel: 'Class II',
    daysBeforeGrade: 15,
    arrivalPosition: 11,
    readerScore: 28,
    pastRate: 9,
    summary:
      'Illustrative demo notice. The patient table may move slightly during a scan, which may cause a blurred image. Repeat the scan if the image is unclear.',
    signals: [
      {
        phrase: 'patient table may move slightly during a scan',
        explanation: '“may move slightly” is a counted motion term.',
      },
    ],
    readerNote:
      'The reader scored this low: a blurry image usually means a repeat scan, not an injury.',
    uncertainty: 'Not likely Class I: the notice describes a repeat scan.',
    nextStep:
      'Share with imaging staff: log scans that need repeating so the service visit can be scheduled.',
  },
];
