namespace Hrms.Application.Abstractions.Storage;

public sealed record DocumentBlobDownload(
    Stream Content,
    string ContentType);

public interface IEmployeeDocumentStorage
{
    Task UploadAsync(
        string blobName,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default);

    Task<DocumentBlobDownload?> OpenReadAsync(
        string blobName,
        CancellationToken cancellationToken = default);

    Task DeleteIfExistsAsync(
        string blobName,
        CancellationToken cancellationToken = default);
}
