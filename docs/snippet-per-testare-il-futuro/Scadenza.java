import java.time.*;

/** The same rule with java.time.Clock. Run: java Scadenza.java */
public class Scadenza {
    static boolean isValid(Clock clock, Instant expiresAt) {
        return clock.instant().isBefore(expiresAt);
    }

    public static void main(String[] args) {
        Instant expiry = Instant.parse("2027-01-01T00:00:00Z");
        for (long nanos : new long[] { -1, 0, 1 }) {
            Clock clock = Clock.fixed(expiry.plusNanos(nanos), ZoneOffset.UTC);
            System.out.println(nanos + " ns: " + isValid(clock, expiry));
        }
    }
}
