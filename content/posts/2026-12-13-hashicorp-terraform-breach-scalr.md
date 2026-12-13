---
title: "The HashiCorp breach, read from a Scalr shop: what happened and what we're changing"
date: 2026-12-13
tags: [terraform, security, supply-chain, hashicorp, scalr, opentofu, ci-cd, devops]
summary: "On 5 December two HashiCorp GitHub bot accounts were used to run secret-stealing CI jobs in 12 repositories, including the AWS, Azure and Google Terraform providers. Four days later HashiCorp found an intruder inside HCP Terraform and switched the service off; it was still down on 12 December. We run Terraform on Scalr, not HCP Terraform, so the intrusion didn't touch our state or variables. The provider supply chain is shared by every Terraform user, though, and Scalr quietly applies the latest version when a root module doesn't pin one. This is the timeline, the attack path, who was exposed to what, and the short list of changes we're making."
---

On 9 December at 16:13 UTC, HashiCorp updated its security bulletin [HCSEC-2026-64](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems-updated-december-8-2026/78844) with a line no Terraform user wants to read: it had "identified unauthorized access within the HCP Terraform environment" and suspended the service. HCP Terraform (the product most people still call Terraform Cloud) and HCP Waypoint went to "full outage" on the [status page](https://status.hashicorp.com/incidents/01M9DS6RZCX399J3JDHHHVJ65W). On 12 December they were still there.

That was the second incident. The first started four days earlier in HashiCorp's own GitHub CI, and it's the one every Terraform user shares, whatever platform runs their plans.

At work we run Terraform and OpenTofu through [Scalr](https://scalr.com). The first question in our team channel was "are we affected?" The honest answer has two parts, and the second one surprised me.

Short version:

1. **The CI breach.** Two HashiCorp bot accounts pushed side branches into 12 repositories on 5 December. CI ran the attacker's code and printed encoded secrets into job logs. Credentials left CI from at least six repos, including the AWS, Azure and Google providers.
2. **The signing keys.** Researchers say release signing keys were among the stolen secrets. HashiCorp says it found no evidence its signing key was taken and no unauthorized signing, and that its releases and providers verify.
3. **The HCP Terraform intrusion.** It was found on 9 December. A "small subset" of customers have been notified. HashiCorp hasn't said how the attacker got in or whether it's the same one.
4. **Scalr users weren't breached.** Scalr is a separate SaaS with its own storage on Google Cloud. Your state and variables in Scalr were never in HCP Terraform.
5. **Scalr users do share the supply chain.** Terraform workspaces pull `hashicorp/*` providers from registry.terraform.io like everyone else. And if a root module has no `required_version`, Scalr runs the latest Terraform or OpenTofu version.
6. **The fix is mostly boring.** Commit lock files, pin versions exactly, stop automated upgrades for a few weeks, and hunt for HCP Terraform tokens nobody remembers creating.

## Timeline

![Swimlane timeline in UTC. GitHub CI: 4 December 23:01, last normal bot sync commit to hashicorp/vault; 5 December 13:59 to 19:54, probe branches pushed into 12 repositories. HashiCorp bulletin: 7 December 18:51, HCSEC-2026-64 published and releases frozen; 8 December 21:49, no evidence the signing key was taken; 9 December 16:13, unauthorized access found in HCP Terraform; 11 December 18:25, a small subset of customers notified. Services: HCP Terraform and Waypoint suspended from 9 December 16:13 and still down on 12 December; OpenTofu freezes its hashicorp provider mirror on 9 December; registry.terraform.io down during Scalr's 10 December notice, 01:01 to 03:50.](/assets/images/hcb-timeline.svg)

HashiCorp gives dates and bulletin timestamps. The minute-by-minute CI activity comes from [Kodem's reconstruction](https://www.kodemsecurity.com/resources/hashicorp-ci-breach) of public GitHub records, so treat those times as researchers' work, not HashiCorp's.

- **4 Dec, 23:01.** Last normal sync commit to `hashicorp/vault` main.
- **5 Dec, 13:59.** First probe branch, `probe-6223-vault-31`, is pushed to `hashicorp/vault`. A CI job runs and tries to send eight named secrets to an outside host.
- **5 Dec, 14:07 to 15:22.** Probe branches and PRs land in `terraform-provider-azurerm`, `-aws`, `-google`, `-google-beta`, `-hcp`, `consul`, `enos` and `go-discover`. Kodem counts six changes of technique in about 80 minutes as the attacker worked around approval gates.
- **5 Dec, 18:47 to 19:54.** `hashibot-web` pushes to `dev-portal`, which still triggers a Vercel preview build despite a `[skip ci]` marker, and adds `ci-exfil-17396.yml` to `packer`. HashiCorp detects the activity the same day.
- **7 Dec, 18:51.** HCSEC-2026-64 goes out. HashiCorp restricts new releases, starts rotating credentials and publishes five indicators of compromise.
- **8 Dec, 21:49.** Update: no evidence that the Signore1 signing key "was compromised or exfiltrated", and no unauthorized successful release signing from 4 to 8 December.
- **9 Dec, 16:13.** Unauthorized access found inside HCP Terraform. The service is suspended. The same day, [OpenTofu](https://opentofu.org/blog/supply-chain-26-12-05/) freezes updates to the `hashicorp/*` providers it mirrors.
- **10 Dec.** [Scalr posts a notice](https://status.scalr.io/incidents/0xgzf0t49hf0) at 01:01 that registry.terraform.io is down and Terraform runs may fail at `init`, then closes it at 03:50. Neither Scalr nor HashiCorp tied the outage to the breach.
- **11 Dec, 18:25.** "A small subset of customers have been impacted, and we have notified those customers directly." HCP Terraform stays suspended for hardening.

## How it happened

![Four-step attack path. One: two HashiCorp GitHub bot accounts, hc-github-team-secure-vault-core and hashibot-web, normally push sync commits; how they were taken is not public. Two: they pushed short-lived probe branches into 12 repositories including vault, packer, dev-portal and the AWS, Azure and Google providers, never touching main or release branches. Three: CI ran the attacker's code through push-triggered workflows dumping toJSON of secrets, Go test init payloads, an edited composite action, and requests for cloud OIDC tokens. Four: secrets left CI hex or base64 encoded in job logs, in one-day workflow artifacts, and in requests to attacker hosts, from at least six repos. Reportedly taken, per researchers: production and staging release signing keys, Signore signing-service credentials, an Artifactory token, a Terraform Registry sync token, GitHub tokens and a Vercel token. HashiCorp said on 8 December it found no evidence the Signore1 key was taken and no unauthorized signing from 4 to 8 December. What held: some runs waited for maintainer approval and never ran, GitHub blocked some runs, and reaching the internal CI Vault failed. Risk A: a provider signed with a real key would pass signature checks, though HashiCorp says releases verify. Risk B: unauthorized access inside HCP Terraform, cause and link not stated.](/assets/images/hcb-attack-path.svg)

The entry point was two bot accounts: `hc-github-team-secure-vault-core`, which pushes sync commits to Vault, and `hashibot-web`, which syncs docs. Both had push access to a lot of repositories. Nobody outside HashiCorp knows how their credentials were obtained.

What makes this one worth studying is what the attacker *didn't* need. Nothing was merged. No main or release branch changed, and Kodem found no `pull_request_target` abuse either. The attacker pushed throwaway branches, and CI ran on them, because that's what CI does on push. Kodem and [Aikido](https://www.aikido.dev/blog/hcp-terraform-unauthorized-access) describe four ways in:

- new push-triggered workflows that read secrets by name or dumped the lot with `toJSON(secrets)`, some also requesting GitHub OIDC tokens for AWS, Azure and GCP roles
- Go test files with payloads in `init()`, such as `zz_probe_6404_test.go` in a PR to the azurerm provider, so the acceptance test job ran them
- an edited composite action in `go-discover`
- a `dev-portal` commit marked `[skip ci]` that Vercel built anyway

GitHub masks secrets in logs by matching the literal string. [Orca](https://orca.security/resources/blog/hashicorp-github-breach-reportedly-exposes-production-signing-keys-threatening-terraform-and-vault-supply-chain/) reports that the attacker hex- and base64-encoded values before printing them, which walks straight past that. Other secrets went out as one-day workflow artifacts or HTTP requests to the hosts in HashiCorp's IOC list.

What was taken is where the sources split. Aikido and Orca list production and staging release signing keys, credentials for Signore (HashiCorp's signing service), an Artifactory token, a Terraform Registry sync token, GitHub tokens and a Vercel token. The signing-key claim started in early reports from BleepingComputer and The Register, which I couldn't load (a 403 and a bot gateway), so I'm relying on how researchers summarised them. HashiCorp hasn't published a list. Its 8 December update says the opposite on the point that matters most: no evidence the Signore1 key was taken, and no unauthorized signing. Its 9 December update says releases on releases.hashicorp.com and the HashiCorp-maintained providers, AWS, Azure and GCP included, were verified authentic. Third-party and partner providers were out of scope.

Some controls held. Orca notes that some runs sat waiting for maintainer approval and never ran, GitHub blocked others, and attempts to reach HashiCorp's internal CI Vault failed. Keeping signing behind a separate service rather than handing the raw key to every CI job looks like the decision that limited the damage, if HashiCorp's findings hold up.

## Impact

Two different things can hurt you here, and it helps to keep them apart.

**The supply chain.** A Terraform provider is a binary that runs with your cloud credentials. Terraform checks the registry's `SHA256SUMS` file against HashiCorp's signing key before installing it. With the real key, a trojanized `hashicorp/aws` would pass that check. HashiCorp says that didn't happen, and nobody has shown a bad release. It's still the reason every vendor's advice this week starts with "stop upgrading".

**The hosted service.** HCP Terraform holds state files, workspace variables and the cloud credentials that runs use. That's the reason to run it, and the reason an intrusion there is serious. HashiCorp hasn't said what the attacker reached. Aikido's summary is blunt: HashiCorp "hasn't said how the attacker got into HCP Terraform". Every HCP Terraform customer, notified or not, has also had no remote runs since 9 December. Three days and counting without a remote `apply` is its own incident for anyone with a change freeze lifting before the holidays.

![Matrix of five setups against three exposures. HCP Terraform: breached with a small subset notified; providers from registry.terraform.io; suspended since 9 December 16:13 UTC. Terraform Enterprise, self-hosted: not affected per HashiCorp; providers from registry.terraform.io; uptime is your own. Scalr with Terraform workspaces up to 1.5.7: separate SaaS on Google Cloud with no HCP dependency; providers from registry.terraform.io; init failed in the 10 December registry outage. Scalr with OpenTofu workspaces: separate SaaS; OpenTofu registry mirror with updates frozen 9 December; not hit by the 10 December outage. Terraform CLI in your own CI: not affected by the intrusion; providers from registry.terraform.io; init fails while the registry is down. Any leftover HCP Terraform token, workspace or private-registry module moves a team into the top row.](/assets/images/hcb-exposure.svg)

## Are we affected? The Scalr answer

**Not by the HCP Terraform intrusion.** Scalr is its own SaaS. Its [security and data overview](https://docs.scalr.io/docs/security-data-overview) says state, plans and run output sit in Scalr-owned Google Cloud buckets in the US, or in your own S3 or GCS bucket if you configured one, and that sensitive variables are stored encrypted. Nothing in Scalr's docs suggests a dependency on HCP Terraform, and its 10 December status notice said "Scalr is fully operational." Our state and variables were never in the environment HashiCorp is cleaning up.

There's one way a Scalr team ends up in the top row anyway: leftovers. Teams that migrated from Terraform Cloud often still have an old organization with workspaces, a user token in a CI secret, or modules sourced from `app.terraform.io`. If anything of ours still lives there, it's in scope, and HashiCorp's advice for HCP customers applies to it.

**Yes, partly, through the supply chain.** Scalr caps Terraform at 1.5.7, the last release under the old licence; anything newer runs on OpenTofu. That gives a Scalr shop two supply chains:

- **Terraform workspaces** install `hashicorp/*` providers from registry.terraform.io, signed by HashiCorp, exactly like everyone else. Scalr's own [write-up](https://scalr.com/learning-center/hashicorp-ci-breach-what-terraform-users-should-do) says it plainly: every platform, Scalr included, "installs the same HashiCorp-signed provider packages". The 10 December registry outage also broke `init` for these workspaces for a few hours.
- **OpenTofu workspaces** install from registry.opentofu.org. OpenTofu keeps its own mirror of the `hashicorp/*` providers. On 9 December it said existing providers in its registry "have not been tampered with" and froze updates to the mirror until HashiCorp finishes. So OpenTofu users can't pull a new `hashicorp/aws` right now even by accident. The outage didn't touch them either.

**The setting that surprised me** is in Scalr's [IaC platform docs](https://docs.scalr.io/docs/iac-platform): the version a workspace runs is taken from `required_version` in the root module, and "if missing, the latest version will be applied." Constraints in child modules aren't read. A root module with no `required_version`, or a loose one like `>= 1.5`, means Scalr picks the newest binary on its next run. That's an automatic upgrade nobody approved, which is exactly what HashiCorp asked users to pause.

## What we're doing about it

The goal is that nothing new reaches `plan` without a person approving it. The diagram shows why the line sits before `plan`: providers execute during plan with the workspace's cloud credentials, so a malicious one acts before any apply approval.

![A Scalr run in six stages with the control at each. Pull request, prevent: commit the lock file, exact required_version in the root module, pin module versions, no Renovate automerge and a release cooldown. Pre-plan policy, prevent: hard-mandatory OPA denying a run with no lock file or an unapproved provider version, following Scalr's Rego example. Init, record: providers from the public registry, the agent cache or a private registry; the supply chain tab logs version, h1 hash and source; not for Terragrunt. Plan, exposed: providers execute with the workspace's cloud credentials, before any approval. Post-plan policy, too late: sees the plan, not the binaries. Apply, limit damage: approval gate for production and short-lived OIDC credentials scoped per workspace. Callout: with no required_version in the root module Scalr applies the latest Terraform or OpenTofu version; child module constraints are not evaluated; Terraform stops at 1.5.7 in Scalr.](/assets/images/hcb-scalr-controls.svg)

### This week

**1. Freeze upgrades.** Turn off automerge for Terraform, OpenTofu and provider bumps, and add a cooldown so a fresh release waits before Renovate proposes it. We're keeping the cooldown after the freeze lifts.

```json
{
  "packageRules": [
    {
      "matchManagers": ["terraform", "terraform-version"],
      "automerge": false,
      "minimumReleaseAge": "14 days"
    }
  ]
}
```

**2. Pin the binary in every root module.** Use an exact `required_version = "1.5.7"` (or the exact OpenTofu version), not a range. In Scalr this is the only thing standing between a workspace and "latest".

**3. Commit a lock file for every root module, with hashes for every platform that runs it.** List every platform that runs the code: typically `linux_amd64` for Scalr agents and `darwin_arm64` for Mac laptops. Without the extra platforms, the first run on the other architecture records whatever it downloads, which is trust on first use all over again.

```bash
terraform providers lock \
  -platform=linux_amd64 -platform=linux_arm64 -platform=darwin_arm64
```

![Three paths through terraform init. A version already in .terraform.lock.hcl, for example hashicorp/aws 6.70.0 as an illustration: init downloads it and the hash must match the recorded h1 or zh value, so a swapped package is rejected even with a valid signature. A new version from a Renovate bump, init -upgrade or a missing lock file: the registry sends SHA256SUMS and a signature checked against HashiCorp's signing key, and the package is accepted with its hashes written to the lock file; a stolen signing key gets through here. CI running init -lockfile=readonly: a version not in the lock file makes init fail, so upgrades only happen in a reviewed PR that changes the lock file.](/assets/images/hcb-lockfile.svg)

The lock file is the control people skip because it shows up as noise in PRs. It's also the only thing in this list that would reject a perfectly signed malicious package, as long as you'd already recorded the good one. In our own GitHub Actions jobs (`fmt`, `validate`, plan previews) we're adding `terraform init -lockfile=readonly`, so a version that isn't in the lock file fails CI instead of being quietly added.

**4. Look at what changed since 4 December.** Any provider version first installed after that date deserves a second look.

```bash
git log -p --since=2026-12-04 -- '*.terraform.lock.hcl'
```

In Scalr, the [supply chain tab](https://docs.scalr.io/docs/workspaces-runs) on each run shows every provider's version, `h1:` checksum and whether it came from the provider cache, the configuration version or a fresh download by `init`. A "Downloaded by init" entry with a version you don't recognise is the thing to chase. (Self-hosted agents need version 1.12.0 or later, and Terragrunt workspaces aren't covered.)

**5. Hunt for HCP Terraform leftovers.** Then revoke whatever turns up and rotate any cloud credential that was ever stored there as a workspace variable.

```bash
grep -rnE 'app\.terraform\.io|backend "remote"|^\s*cloud\s*\{' --include='*.tf' .
grep -rnE 'TF_TOKEN_app_terraform_io|TFE_TOKEN|TF_API_TOKEN' .github/ .gitlab-ci.yml 2>/dev/null
ls ~/.terraform.d/credentials.tfrc.json
```

**6. Check the IOCs.** HashiCorp published `154.192.25[.]245`, `32.197.127[.]15`, `84.75.40[.]249`, `euploading[.]com` and `app.lhr[.]life`. Search CloudTrail, VPC flow logs and DNS logs from 5 December onward. A hit would mean someone used a stolen credential against your account, so it's unlikely for a Scalr-only team. It's still a cheap search.

### This quarter

**Make the lock file mandatory in Scalr.** A hard-mandatory pre-plan OPA policy can reject any run whose commit has no lock file, or one pinning a `hashicorp/*` version we haven't approved. Scalr's learning-centre article has a Rego example to start from. Post-plan policies are no help here: they see the plan, after `init` and `plan` have already run the provider.

**Pin modules exactly.** The lock file covers providers only. A module pinned to `~> 5.0` can pick up a new release and, with it, a new provider constraint.

**Move workspaces off Terraform 1.5.7.** It's the ceiling in Scalr and it's not getting newer. OpenTofu has its own registry and signing, and the mirror freeze this week shows that's a real second supply chain, not just a fork.

**Consider a private provider registry for the core providers.** Scalr's [private provider registry](https://docs.scalr.io/docs/private-provider-registry) takes packages with a `SHA256SUMS` file signed by your own GPG key. That puts a person on your team between a HashiCorp release and your runs. It's real work to maintain, so we'll only do it for `aws` and the handful of providers that touch production.

## What we learned

**Push access is code execution, with secrets.** Branch protection kept every main and release branch clean, and it didn't matter. Any account that can push a branch can make CI run with whatever secrets those workflows can read. In our own repos that means release and cloud credentials go into GitHub environments with deployment-branch rules, OIDC trust policies are restricted to `refs/heads/main`, and bot accounts get tokens scoped to the repos they actually sync.

**Log masking isn't a control.** It matches strings. `base64` defeats it in one line. Treat anything a job can read as something it can send.

**Keep signing where CI can't reach.** HashiCorp's signing service sat behind its own credentials, and the attempt to reach the internal CI Vault failed. If its findings hold, that separation is why this is a scare about keys and not a recall of signed binaries.

**A hosted control plane is a concentration risk, whoever runs it.** We're not on HCP Terraform, but we are on a hosted platform, and Scalr could have a bad week too. The questions this raised for us apply to any vendor: can we run an apply from a CI runner if the platform disappears for four days? Is our state in a bucket we can read without them? For Scalr, the customer-bucket option for state is what makes the answer yes.

**Most of the defence was already in Terraform.** Lock files, exact pins and `-lockfile=readonly` have been there for years. The teams calmest this week were the ones that had turned them on before they needed them.

HashiCorp says the investigation is ongoing and HCP Terraform will come back after hardening. I'll update this post when the bulletin says the signing credentials have been rotated, which is the point at which upgrades become safe again.

## References

- [HCSEC-2026-64: Security update regarding HashiCorp CI systems](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems-updated-december-8-2026/78844) (HashiCorp bulletin, updated to 11 December)
- [HCP Terraform incident](https://status.hashicorp.com/incidents/01M9DS6RZCX399J3JDHHHVJ65W) (HashiCorp status page)
- [HashiCorp CI breach: IOCs and what to check now](https://www.kodemsecurity.com/resources/hashicorp-ci-breach) (Kodem, timeline reconstruction from GitHub records)
- [HashiCorp suspends HCP Terraform after finding unauthorized access](https://www.aikido.dev/blog/hcp-terraform-unauthorized-access) (Aikido)
- [HashiCorp GitHub breach reportedly exposes production signing keys](https://orca.security/resources/blog/hashicorp-github-breach-reportedly-exposes-production-signing-keys-threatening-terraform-and-vault-supply-chain/) (Orca)
- [OpenTofu statement on the HashiCorp supply chain incident](https://opentofu.org/blog/supply-chain-26-12-05/) (OpenTofu, 9 December)
- [HashiCorp CI breach: what Terraform users should do](https://scalr.com/learning-center/hashicorp-ci-breach-what-terraform-users-should-do) (Scalr learning centre)
- [Notice: public Terraform registry unavailable](https://status.scalr.io/incidents/0xgzf0t49hf0) (Scalr status, 10 December)
- Scalr docs: [IaC platform](https://docs.scalr.io/docs/iac-platform), [security and data overview](https://docs.scalr.io/docs/security-data-overview), [workspace runs and the supply chain tab](https://docs.scalr.io/docs/workspaces-runs), [provider cache](https://docs.scalr.io/docs/providers-cache), [private provider registry](https://docs.scalr.io/docs/private-provider-registry), [policy as code](https://docs.scalr.io/docs/policy-as-code)
- [Dependency lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock) (Terraform docs)
- [Renovate `minimumReleaseAge`](https://docs.renovatebot.com/configuration-options/#minimumreleaseage)
- Earlier on this site: [Terraform as the control plane for enterprise cloud infrastructure](/notes/2026-10-04-terraform-cloud-infrastructure-iac)
