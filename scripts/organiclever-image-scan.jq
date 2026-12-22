# Accepts a Trivy JSON report only when both package classes were scanned and no vulnerability is unwaived.
# The scan reads only scripts/organiclever-image.trivyignore.yaml, so a modified finding comes from that register.
# A waived finding is reported with status "ignored", and only that status passes.
.Results | type == "array" and
  any(.[]; .Class == "os-pkgs" and .Type == "alpine" and ((.Packages // []) | length > 0)) and
  any(.[]; .Class == "lang-pkgs" and .Type == "node-pkg" and ((.Packages // []) | length > 0)) and
  all(.[]; ((.Vulnerabilities // []) | length == 0) and
           ((.ExperimentalModifiedFindings // []) | all(.Status == "ignored")))
