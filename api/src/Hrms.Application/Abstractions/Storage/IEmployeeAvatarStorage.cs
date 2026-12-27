namespace Hrms.Application.Abstractions.Storage;

public sealed record AvatarBlobDownload(
    Stream Content,
    string ContentType);

public interface IEmployeeAvatarStorage
{
    Task UploadAsync(
        string blobName,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default);

    Task<AvatarBlobDownload?> OpenReadAsync(
        string blobName,
        CancellationToken cancellationToken = default);

    Task DeleteIfExistsAsync(
        string blobName,
        CancellationToken cancellationToken = default);
}
