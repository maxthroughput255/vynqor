using System.Security.Cryptography;
using System.Text;

namespace Hrms.Application.Features.Security;

public static class TotpHelper
{
    private const string Base32Alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    public static string GenerateBase32Secret(int byteLength = 20)
    {
        var bytes = RandomNumberGenerator.GetBytes(byteLength);
        return EncodeBase32(bytes);
    }

    public static string BuildOtpAuthUri(string issuer, string accountName, string base32Secret)
    {
        var escapedIssuer = Uri.EscapeDataString(issuer);
        var escapedAccount = Uri.EscapeDataString(accountName);
        return $"otpauth://totp/{escapedIssuer}:{escapedAccount}?secret={base32Secret}&issuer={escapedIssuer}&digits=6&period=30";
    }

    public static string ComputeCode(string base32Secret, DateTime? utcNow = null, long stepOffset = 0)
    {
        var secretBytes = DecodeBase32(base32Secret);
        var unixSeconds = new DateTimeOffset(DateTime.SpecifyKind(utcNow ?? DateTime.UtcNow, DateTimeKind.Utc)).ToUnixTimeSeconds();
        var counter = (unixSeconds / 30) + stepOffset;

        var counterBytes = BitConverter.GetBytes(counter);
        if (BitConverter.IsLittleEndian) Array.Reverse(counterBytes);

        using var hmac = new HMACSHA1(secretBytes);
        var hash = hmac.ComputeHash(counterBytes);
        var offset = hash[^1] & 0x0F;
        var binaryCode =
            ((hash[offset] & 0x7F) << 24)
            | (hash[offset + 1] << 16)
            | (hash[offset + 2] << 8)
            | hash[offset + 3];

        var otp = binaryCode % 1_000_000;
        return otp.ToString("D6");
    }

    public static bool VerifyCode(string? base32Secret, string? code, DateTime? utcNow = null)
    {
        if (string.IsNullOrWhiteSpace(base32Secret) || string.IsNullOrWhiteSpace(code))
        {
            return false;
        }

        var normalized = code.Trim().Replace(" ", string.Empty);
        if (normalized.Length != 6 || !normalized.All(char.IsDigit))
        {
            return false;
        }

        for (long offset = -1; offset <= 1; offset++)
        {
            var expected = ComputeCode(base32Secret, utcNow, offset);
            if (CryptographicOperations.FixedTimeEquals(
                Encoding.UTF8.GetBytes(normalized),
                Encoding.UTF8.GetBytes(expected)))
            {
                return true;
            }
        }

        return false;
    }

    public static List<string> GenerateRecoveryCodes(int count = 8)
    {
        var codes = new List<string>(count);
        for (var i = 0; i < count; i++)
        {
            var raw = RandomNumberGenerator.GetHexString(8, lowercase: false);
            codes.Add($"{raw[..4]}-{raw[4..]}");
        }
        return codes;
    }

    private static string EncodeBase32(byte[] data)
    {
        var sb = new StringBuilder();
        int buffer = 0;
        int bitsLeft = 0;
        foreach (var b in data)
        {
            buffer = (buffer << 8) | b;
            bitsLeft += 8;
            while (bitsLeft >= 5)
            {
                sb.Append(Base32Alphabet[(buffer >> (bitsLeft - 5)) & 31]);
                bitsLeft -= 5;
            }
        }
        if (bitsLeft > 0)
        {
            sb.Append(Base32Alphabet[(buffer << (5 - bitsLeft)) & 31]);
        }
        return sb.ToString();
    }

    private static byte[] DecodeBase32(string base32)
    {
        var clean = base32.Trim().TrimEnd('=').ToUpperInvariant();
        var bytes = new List<byte>((clean.Length * 5) / 8);
        int buffer = 0;
        int bitsLeft = 0;
        foreach (var ch in clean)
        {
            var idx = Base32Alphabet.IndexOf(ch);
            if (idx < 0) continue;
            buffer = (buffer << 5) | idx;
            bitsLeft += 5;
            if (bitsLeft >= 8)
            {
                bytes.Add((byte)((buffer >> (bitsLeft - 8)) & 0xFF));
                bitsLeft -= 8;
            }
        }
        return [.. bytes];
    }
}
