using Azure;
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Common;
using Microsoft.Extensions.Configuration;

namespace Hrms.Infrastructure.Storage;

public sealed class AzuriteBlobAvatarStorage(IConfiguration configuration) : IEmployeeAvatarStorage
{
    private readonly string _connectionString =
        configuration["BlobStorage:ConnectionString"] ?? "UseDevelopmentStorage=true";
    private readonly string _containerName =
        configuration["BlobStorage:AvatarContainer"] ?? "employee-avatars";

    private async Task<BlobContainerClient> GetContainerAsync(CancellationToken ct)
    {
        try
        {
            var options = new BlobClientOptions(BlobClientOptions.ServiceVersion.V2024_11_04);
            var service = new BlobServiceClient(_connectionString, options);
            var container = service.GetBlobContainerClient(_containerName);
            await container.CreateIfNotExistsAsync(PublicAccessType.None, cancellationToken: ct);
            return container;
        }
        catch (HttpRequestException)
        {
            throw new BusinessRuleException(
                "Blob storage is currently unreachable. Start the local Azurite instance on port 10000 and retry.");
        }
        catch (RequestFailedException ex) when (ex.Status == 0)
        {
            throw new BusinessRuleException(
                "Blob storage is currently unreachable. Start the local Azurite instance on port 10000 and retry.");
        }
        catch (RequestFailedException ex)
        {
            throw new BusinessRuleException($"Blob storage request failed ({ex.Status} {ex.ErrorCode}): {ex.Message}");
        }
    }

    public async Task UploadAsync(
        string blobName,
        Stream content,
        string contentType,
        CancellationToken cancellationToken = default)
    {
        var container = await GetContainerAsync(cancellationToken);
        var blob = container.GetBlobClient(blobName);
        try
        {
            await blob.UploadAsync(
                content,
                new BlobUploadOptions
                {
                    HttpHeaders = new BlobHttpHeaders { ContentType = contentType },
                },
                cancellationToken);
        }
        catch (Exception ex) when (ex is RequestFailedException or HttpRequestException or AggregateException)
        {
            throw new BusinessRuleException(
                "Unable to store employee photo in Azurite blob storage. Ensure Azurite is running on port 10000.");
        }
    }

    public async Task<AvatarBlobDownload?> OpenReadAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        var container = await GetContainerAsync(cancellationToken);
        var blob = container.GetBlobClient(blobName);
        try
        {
            if (!await blob.ExistsAsync(cancellationToken))
            {
                return null;
            }

            var response = await blob.DownloadStreamingAsync(cancellationToken: cancellationToken);
            var contentType = response.Value.Details.ContentType;
            return new AvatarBlobDownload(
                response.Value.Content,
                string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType);
        }
        catch (RequestFailedException ex) when (ex.Status == 404)
        {
            return null;
        }
    }

    public async Task DeleteIfExistsAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var container = await GetContainerAsync(cancellationToken);
            await container.GetBlobClient(blobName).DeleteIfExistsAsync(
                DeleteSnapshotsOption.IncludeSnapshots,
                cancellationToken: cancellationToken);
        }
        catch (BusinessRuleException)
        {
            // Ignore cleanup failure if local Azurite container is offline
        }
    }
}
