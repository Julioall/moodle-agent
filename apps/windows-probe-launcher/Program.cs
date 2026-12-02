using System.Diagnostics;

try
{
    string root = AppContext.BaseDirectory;
    var start = new ProcessStartInfo(Path.Combine(root, "node.exe"))
    {
        UseShellExecute = false,
        CreateNoWindow = true,
        WorkingDirectory = root,
        RedirectStandardInput = true,
        RedirectStandardOutput = true,
    };
    start.Environment.Remove("NODE_OPTIONS");
    start.Environment.Remove("NODE_PATH");
    start.ArgumentList.Add(Path.Combine(root, "..", "local-engine", "transport-probe.js"));
    using var child = Process.Start(start) ?? throw new InvalidOperationException();
    _ = ForwardInput(child);
    await child.StandardOutput.BaseStream.CopyToAsync(Console.OpenStandardOutput());
    await child.WaitForExitAsync();
    return child.ExitCode;
}
catch
{
    Console.Error.WriteLine("Moodle Agent transport launcher failed.");
    return 1;
}

static async Task ForwardInput(Process child)
{
    try
    {
        using Stream destination = child.StandardInput.BaseStream;
        await Console.OpenStandardInput().CopyToAsync(destination);
    }
    catch (IOException)
    {
        // The one-shot child can close its input after answering.
    }
}
