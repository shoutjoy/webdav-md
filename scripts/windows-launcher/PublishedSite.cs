using System;
using System.IO;
using System.Net;
using System.Web.Script.Serialization;
using System.Collections.Generic;

internal sealed partial class Launcher
{
    const string PublishedSite = "https://shoutjoy.github.io/webdav-md/";
    bool publishedWhenReady;
    void OpenPublishedSite()
    {
        if (LocalLoginStore.Load() == null) {
            Note("저장된 계정이 없습니다. 접속 정보 설정에서 저장하면 배포 사이트에도 입력할 수 있습니다.");
            Open(PublishedSite); return;
        }
        publishedWhenReady = true;
        if (ready && server != null && !server.HasExited) LaunchPublishedWithLogin();
        else StartServer();
    }
    void LaunchPublishedWithLogin()
    {
        publishedWhenReady = false;
        var request = (HttpWebRequest)WebRequest.Create(Program.Url + "api/published-login-ticket");
        request.Method = "POST"; request.Proxy = null; request.Timeout = 10000; request.ContentLength = 0;
        request.Headers.Add("X-WebDAV-Local-Login", "1");
        using (var response = request.GetResponse()) using (var reader = new StreamReader(response.GetResponseStream())) {
            var result = new JavaScriptSerializer().Deserialize<Dictionary<string, string>>(reader.ReadToEnd());
            string destination;
            if (result == null || !result.TryGetValue("url", out destination) || !destination.StartsWith(PublishedSite + "#webdav-launch=", StringComparison.Ordinal) || !System.Text.RegularExpressions.Regex.IsMatch(destination.Substring(PublishedSite.Length), "^#webdav-launch=[a-f0-9]{64}$")) throw new Exception("배포 사이트 로그인 전달 응답이 올바르지 않습니다.");
            // Only a short-lived one-time ticket is in the fragment; never the password.
            Open(destination);
        }
    }
}
