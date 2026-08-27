// Weighted keyword classifier config. Free, local, no AI API.
// title matches score higher (more intentional signal), body/tags/hashtags score lower.
module.exports = {
  'Speech': {
    title: ['speech', 'address', 'addresses the nation', 'full speech', 'keynote', 'remarks',
            'addresses', 'independence day speech', 'republic day speech', 'national address',
            'live address', 'full address', 'address to the nation'],
    body: ['speech', 'address', 'keynote', 'remarks', 'delivered a speech', 'addressed the nation'],
    tags: ['speech', 'address', 'keynote', 'nationaladdress']
  },
  'Interview': {
    title: ['interview', 'exclusive interview', 'in conversation with', 'talks to', 'speaks to',
            'q&a', 'sits down with', 'exclusive with', 'one on one', 'in conversation',
            'speaks exclusively', 'exclusive chat', 'candid conversation'],
    body: ['interview', 'in conversation', 'exclusive chat', 'speaks exclusively', 'sat down with',
           'in this interview', 'during the interview'],
    tags: ['interview', 'exclusiveinterview', 'conversation', 'qanda']
  },
  'Special Report': {
    title: ['special report', 'investigation', 'ground report', 'exclusive report', 'special coverage',
            'in-depth', 'ground zero', 'reality check', 'inside story', 'expose', 'sting operation',
            'field report', 'special series'],
    body: ['investigation', 'special report', 'ground report', 'exclusive report', 'in-depth look',
           'undercover', 'reveals'],
    tags: ['specialreport', 'investigation', 'groundreport', 'exclusivereport', 'realitycheck']
  },
  'News Bulletin': {
    title: ['bulletin', 'news bulletin', 'headlines', 'top news', 'morning bulletin', 'evening bulletin',
            'news roundup', 'top stories', 'news at', 'this hour', 'news wrap', 'daily news',
            'morning news', 'night bulletin', 'prime time'],
    body: ['bulletin', 'top headlines', 'news roundup', "today's news", 'top stories'],
    tags: ['bulletin', 'newsbulletin', 'headlines', 'topnews', 'primetime']
  },
  'Discussion Show': {
    title: ['discussion', 'debate', 'panel discussion', 'roundtable', 'talk show', 'panel',
            'grand debate', 'national debate', 'big debate', 'panelists', 'analysis with'],
    body: ['panel discussion', 'debate', 'roundtable', 'panellists', 'panelists discuss', 'panel of experts'],
    tags: ['debate', 'panel', 'discussion', 'talkshow', 'nationaldebate']
  },
  'Press Conference': {
    title: ['press conference', 'press briefing', 'media briefing', 'presser', 'addresses media',
            'speaks to media', 'briefing', 'press meet', 'media interaction', 'addresses press'],
    body: ['press conference', 'press briefing', 'media briefing', 'spoke to reporters',
           'addressed reporters', 'told reporters', 'media interaction'],
    tags: ['pressconference', 'pressbriefing', 'mediabriefing', 'pressmeet']
  }
};
