using System;
using System.Diagnostics;
using System.Threading.Tasks;
using Microsoft.Extensions.Time.Testing;

// The official fake clock: the three boundary tests, a 30-day wait, and what its stopwatch does when the wall clock goes back.
var expiry = new DateTimeOffset(2027, 1, 1, 0, 0, 0, TimeSpan.Zero);
var clock = new FakeTimeProvider(expiry.AddTicks(-1));

Check(IsValid(clock, expiry), "one tick before: valid");
clock.Advance(TimeSpan.FromTicks(1));
Check(!IsValid(clock, expiry), "at the expiry: not valid");
clock.Advance(TimeSpan.FromTicks(1));
Check(!IsValid(clock, expiry), "one tick after: not valid");

var real = Stopwatch.StartNew();
Task wait = Task.Delay(TimeSpan.FromDays(30), clock);
Check(!wait.IsCompleted, "the 30-day wait has not finished");
clock.Advance(TimeSpan.FromDays(30));
await wait;
Console.WriteLine($"ok  the 30-day wait finished in {real.ElapsedMilliseconds} ms of real time");

long start = clock.GetTimestamp();
clock.AdjustTime(clock.GetUtcNow().AddSeconds(-1));
Console.WriteLine($"wall clock back by 1 s, its stopwatch says {clock.GetElapsedTime(start).TotalMilliseconds} ms");

static bool IsValid(TimeProvider clock, DateTimeOffset expiresAt) => clock.GetUtcNow() < expiresAt;

static void Check(bool condition, string name)
{
    if (!condition) throw new InvalidOperationException($"FAILED: {name}");
    Console.WriteLine($"ok  {name}");
}
