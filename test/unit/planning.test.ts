import {expect,it} from "vitest";
import {validShoot,calendarOptions,displayDay,analyticsPeriod} from "../../src/domain/planning";
it("validates real UTC shoot dates and shifts display dates by time zone",()=>{
 expect(validShoot("2030-11-20T23:30")).toBe("2030-11-20 23:30:00");
 expect(validShoot("")).toBeNull();
 expect(()=>validShoot("2030-02-30T12:00")).toThrow();
 expect(()=>validShoot("2030-11-20T25:00")).toThrow();
 expect(displayDay(new Date("2030-11-20T23:30:00Z"),"Europe/Istanbul")).toBe("2030-11-21");
 expect(displayDay(new Date("2030-11-20T23:30:00Z"),"UTC")).toBe("2030-11-20");
});
it("plans leap months and bounded display filters",()=>{
 const result=calendarOptions(new URLSearchParams("month=2028-02&zone=Asia/Dubai"));
 expect(result.days.filter(Boolean)).toHaveLength(29);
 expect(result.prev).toBe("2028-01");expect(result.next).toBe("2028-03");
 expect(calendarOptions(new URLSearchParams("month=bad&zone=none"),new Date("2026-12-01T01:00:00Z")).month).toBe("2026-12");
 expect(analyticsPeriod("90")).toBe(90);expect(analyticsPeriod("10000")).toBe(30);
});
