using System;

/// <summary>
/// A hand-cranked clock with two hands: the wall clock (GetUtcNow) and the stopwatch (GetTimestamp).
/// Timers are NOT supported: CreateTimer still uses real time. For those use the official FakeTimeProvider.
/// Not thread-safe: meant for single-threaded examples.
/// </summary>
public sealed class ManualClock(DateTimeOffset start) : TimeProvider
{
    private DateTimeOffset _wall = start.ToUniversalTime();
    private long _stopwatch;

    public override DateTimeOffset GetUtcNow() => _wall;
    public override long GetTimestamp() => _stopwatch;
    public override long TimestampFrequency => TimeSpan.TicksPerSecond;

    /// <summary>Time goes by: both hands move.</summary>
    public void Advance(TimeSpan amount)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(amount, TimeSpan.Zero);
        _wall += amount;
        _stopwatch += amount.Ticks;
    }

    /// <summary>Somebody corrects the wall clock: the stopwatch does not notice.</summary>
    public void AdjustWallClock(TimeSpan correction) => _wall += correction;
}
