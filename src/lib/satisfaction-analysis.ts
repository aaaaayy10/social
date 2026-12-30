export type SatisfactionSurvey = {"year":number;"updatedOn":string;"report":{"source":string;"sourceSha256":string;"pages":number;"redExcludedPages":(number)[]};"method":{"responseUnit":string;"validRule":string;"scoreRule":string;"period":string};"questions":({"code":string;"label":string;"type":string;"options":({"code":number;"label":string})[]})[];"groups":({"id":string;"label":string;"source":string;"sourceSha256":string;"responses":number;"questions":({"code":string;"valid":number;"blank":number;"noResponse":number;"notApplicable":number;"invalid":number;"counts":({"code":number;"count":number})[];"sum":number|null})[];"age":{"valid":number;"sum":number;"bands":({"label":string;"count":number})[];"under60":number};"services":{"respondents":number;"overSelectionRows":number};"inputSheet":string})[]};


export type SurveyGroup = "all" | "hobby" | "lifelong";
export type SurveyQuestion = SatisfactionSurvey["questions"][number];
export const surveyRatio = (part: number, total: number) => total > 0 ? part / total * 100 : null;
export function createSurveyAnalysis(data:SatisfactionSurvey){
const surveyGroups = (group: SurveyGroup) => data.groups.filter(item => group === "all" || item.id === group);

function surveyQuestion(code: string, group: SurveyGroup = "all") {
  const definition = data.questions.find(item => item.code === code);
  if (!definition) throw new Error(`알 수 없는 설문 문항: ${code}`);
  const groups = surveyGroups(group);
  const records = groups.map(item => item.questions.find(question => question.code === code)!);
  const valid = records.reduce((sum, item) => sum + item.valid, 0);
  const responses = groups.reduce((sum, item) => sum + item.responses, 0);
  const options = definition.options.map(option => ({ ...option, count: records.reduce((sum, item) => sum + (item.counts.find(count => count.code === option.code)?.count ?? 0), 0) }));
  const scale = definition.type === "척도(평균계산)";
  const sum = scale ? records.reduce((total, item) => total + (item.sum ?? 0), 0) : null;
  const mean = sum !== null && valid > 0 ? sum / valid : null;
  const positive = scale ? options.filter(item => item.code >= 3).reduce((total, item) => total + item.count, 0) : null;
  return {
    ...definition, responses, valid, options, sum, mean,
    score100: mean === null ? null : mean / 4 * 100,
    positive, negative: positive === null ? null : valid - positive,
    positiveRate: positive === null ? null : surveyRatio(positive, valid),
    missing: responses - valid,
    blank: records.reduce((total, item) => total + item.blank, 0),
    noResponse: records.reduce((total, item) => total + item.noResponse, 0),
    notApplicable: records.reduce((total, item) => total + item.notApplicable, 0),
    invalid: records.reduce((total, item) => total + item.invalid, 0),
  };
}

function surveyAge(group: SurveyGroup) {
  const groups = surveyGroups(group), valid = groups.reduce((sum, item) => sum + item.age.valid, 0);
  return {
    valid, mean: valid > 0 ? groups.reduce((sum, item) => sum + item.age.sum, 0) / valid : null,
    bands: data.groups[0].age.bands.map(band => ({ label: band.label, count: groups.reduce((sum, item) => sum + (item.age.bands.find(row => row.label === band.label)?.count ?? 0), 0) })),
  };
}

function surveyServices(group: SurveyGroup) {
  const groups = surveyGroups(group);
  const respondents = groups.reduce((sum, item) => sum + item.services.respondents, 0);
  const options = data.questions.filter(item => item.code.startsWith("g4_")).map(definition => {
    const count = surveyQuestion(definition.code, group).options.find(option => option.code === 1)?.count ?? 0;
    return { label: definition.label.split(": ").at(-1)!, count };
  });
  const choices = options.reduce((sum, item) => sum + item.count, 0);
  return { respondents, choices, options, overSelectionRows: groups.reduce((sum, item) => sum + item.services.overSelectionRows, 0) };
}

return {surveyGroups,surveyQuestion,surveyAge,surveyServices};
}
export const satisfactionQualityCodes = ["pr_all", "oc_all", "en_all", "fe1", "fe2", "fe3", "fe4", "fe5"];
export const satisfactionNeedCodes = ["b1", "b1_1", "b4", "b5", "b6", "b7", "b8", "b9"];
export const satisfactionOperationCodes = ["b3_1", "b3_2", "b3_3", "b3_4", "b3_5"];
