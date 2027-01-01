using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;

var expiry = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
var tick = TimeSpan.FromTicks(1);

Console.WriteLine("== 1. Three tests on the boundary");
var clock = new ManualClock(expiry - tick);
Check(IsValid(clock, expiry), "one tick before: valid");
clock.Advance(tick);
Check(!IsValid(clock, expiry), "at the expiry: not valid");
clock.Advance(tick);
Check(!IsValid(clock, expiry), "one tick after: not valid");

Console.WriteLine("== 2. Which test catches which mutant of '<'");
var mutants = new (string Name, Func<DateTimeOffset, DateTimeOffset, bool> Rule)[]
{
    ("<  (original)", (n, e) => n < e), ("<=", (n, e) => n <= e), ("!=", (n, e) => n != e),
    ("==", (n, e) => n == e), (">", (n, e) => n > e), (">=", (n, e) => n >= e),
    ("always false", (_, _) => false),
};
foreach (var (name, rule) in mutants)
{
    bool before = rule(expiry - tick, expiry), at = !rule(expiry, expiry), after = !rule(expiry + tick, expiry);
    Console.WriteLine($"{name,-14} before={(before ? "pass" : "FAIL")} at={(at ? "pass" : "FAIL")} after={(after ? "pass" : "FAIL")}");
}

Console.WriteLine("== 3. The player that froze, one day at a time, 1980-2012");
var player = new ManualClock(new DateTimeOffset(1980, 1, 1, 12, 0, 0, TimeSpan.Zero));
var frozen = new List<DateTimeOffset>();
int visited = 0;
var sw = Stopwatch.StartNew();
while (player.GetUtcNow().Year <= 2012)
{
    if (YearOf(player) is null) frozen.Add(player.GetUtcNow());
    visited++;
    player.Advance(TimeSpan.FromDays(1));
}
sw.Stop();
Console.WriteLine($"days visited: {visited}, frozen: {frozen.Count}, real time: {sw.Elapsed.TotalMilliseconds:F1} ms");
Console.WriteLine(string.Join(", ", frozen.Select(d => d.ToString("yyyy-MM-dd"))));

Console.WriteLine("== 4. Midnight UTC, seen from elsewhere");
foreach (var id in new[] { "Europe/Rome", "Asia/Tokyo", "America/New_York" })
    Console.WriteLine($"{id,-18} {TimeZoneInfo.ConvertTime(expiry, TimeZoneInfo.FindSystemTimeZoneById(id)):yyyy-MM-dd HH:mm}");

Console.WriteLine("== 5. Instant versus duration when somebody puts the wall clock back by one second");
var server = new ManualClock(expiry);
DateTimeOffset wallStart = server.GetUtcNow();
long watchStart = server.GetTimestamp();
server.Advance(TimeSpan.FromMilliseconds(30));
server.AdjustWallClock(TimeSpan.FromSeconds(-1));
Console.WriteLine($"wall clock difference: {(server.GetUtcNow() - wallStart).TotalMilliseconds} ms");
Console.WriteLine($"stopwatch difference:  {server.GetElapsedTime(watchStart).TotalMilliseconds} ms");

Console.WriteLine("== 6. The clock of the original package: 30 days by hand, what does the stopwatch say?");
var old = new WallOnlyClock(expiry);
long t0 = old.GetTimestamp();
old.Advance(TimeSpan.FromDays(30));
Console.WriteLine($"wall: {(old.GetUtcNow() - expiry).TotalDays} days, stopwatch under 1 s: {old.GetElapsedTime(t0) < TimeSpan.FromSeconds(1)}");

Console.WriteLine("== 7. How many instants does DateTime know?");
Console.WriteLine($"{DateTime.MaxValue.Ticks + 1:N0} ticks from {DateTime.MinValue:yyyy-MM-dd} to {DateTime.MaxValue:yyyy-MM-dd}; ticks per second {TimeSpan.TicksPerSecond:N0}");
Console.WriteLine("PASS");

static bool IsValid(TimeProvider clock, DateTimeOffset expiresAt) => clock.GetUtcNow() < expiresAt;

// Same logic as the published loop (day 1 = 1 January 1980). Returns null where the original would loop forever.
static int? YearOf(TimeProvider clock)
{
    int days = (clock.GetUtcNow().UtcDateTime.Date - new DateTime(1980, 1, 1)).Days + 1;
    int year = 1980;
    while (days > 365)
    {
        if (DateTime.IsLeapYear(year))
        {
            if (days > 366) { days -= 366; year++; }
            else return null; // days == 366: nothing changes, the original never leaves the loop
        }
        else { days -= 365; year++; }
    }
    if (year != clock.GetUtcNow().Year) throw new InvalidOperationException($"wrong year on {clock.GetUtcNow():yyyy-MM-dd}");
    return year;
}

static void Check(bool condition, string name)
{
    if (!condition) throw new InvalidOperationException($"FAILED: {name}");
    Console.WriteLine($"ok  {name}");
}

/// <summary>ManualClock as it was in the source package: only the wall clock is under control.</summary>
sealed class WallOnlyClock(DateTimeOffset now) : TimeProvider
{
    private DateTimeOffset _current = now;
    public override DateTimeOffset GetUtcNow() => _current;
    public void Advance(TimeSpan amount) => _current += amount;
}
