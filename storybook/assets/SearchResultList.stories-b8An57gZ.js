import{j as e,r as o,X as h}from"./iframe-D_DdQ-Pr.js";import{s as y,M as S}from"./api-eC5Nk4KJ.js";import{c as L}from"./SearchResult-BYmqzlm5.js";import{S as s}from"./SearchResultList-BlQYaJTe.js";import{S as q}from"./SearchContext-CKE-lUOG.js";import{L as f}from"./ListItemText-8tOnYIPN.js";import{H as x}from"./DefaultResultListItem-DxmS1Wg4.js";import{C as j}from"./icons-lt8MCsB4.js";import{w as P,c as C}from"./appWrappers-CGtI1UCB.js";import{L as w}from"./ListItem-h9EiUaQb.js";import{L as A}from"./ListItemIcon-DJEWskme.js";import{c as _}from"./Plugin-bH0w7iqH.js";import{S as R}from"./Grid-BMG7krsW.js";import{L as W}from"./Link-DL80Vzkj.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-CSUpMkEK.js";import"./useAsync-rSzCkO_W.js";import"./useMountedState-DvmiVw_i.js";import"./lodash-BeFoz0Oe.js";import"./useElementFilter-C3co9zQY.js";import"./componentData-CljpvzmT.js";import"./List-BBuQ1tbI.js";import"./ListContext-FB2xCtc1.js";import"./translation-DgiDCMM7.js";import"./EmptyState-D__96p-T.js";import"./makeStyles-B6ick5vl.js";import"./Progress-YuAjnOLD.js";import"./LinearProgress-DVg8C-FO.js";import"./Box-BSUpF-_n.js";import"./styled-CpthwMAl.js";import"./ResponseErrorPanel-HuZ8nAYq.js";import"./ErrorPanel-hP5XaGtF.js";import"./WarningPanel-BQq7HZRe.js";import"./ExpandMore-Cag5Wnit.js";import"./AccordionDetails-Bs5hebDG.js";import"./index-B9sM2jn7.js";import"./Collapse-JP41IJDt.js";import"./MarkdownContent-BUKhgXFU.js";import"./CopyTextButton-DJTfMPHD.js";import"./useCopyToClipboard-2wYmDGlW.js";import"./Tooltip-BYE4KTvv.js";import"./useObjectRef-CNuQfHH9.js";import"./useOverlayTriggerState-B6Fu3u8D.js";import"./utils-BMKRX00a.js";import"./useFocusRing-BihVy0GW.js";import"./number-Dxdf4kZ8.js";import"./I18nProvider-BHUdWG_M.js";import"./useControlledState-DOQYsutZ.js";import"./useTooltipTriggerState-ClDNNtCJ.js";import"./animation-DxQDsEW-.js";import"./useHover-mF-a0KQE.js";import"./ButtonIcon-pPxG3cxI.js";import"./Button-UbIkb40J.js";import"./Label-KB4_Joi_.js";import"./Hidden-BHujS8Kb.js";import"./useLabel-CVrJsnoU.js";import"./useLabels-CKbGNRe4.js";import"./useButton-DfYloWzG.js";import"./usePress-AR6hBwjL.js";import"./textSelection-BlZwlp1w.js";import"./getMetaValue-CEUpHiok.js";import"./index-D9SZbuyE.js";import"./Divider-DQXXmJw0.js";import"./CodeSnippet-DAnVmIhl.js";import"./useApp-eQom_P2I.js";import"./index-DSy8NTW0.js";import"./WebStorage-5rXcwBRf.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-MnFweK4h.js";import"./useIsomorphicLayoutEffect-CXG2X2-6.js";import"./BUIProvider-lwDKrzWS.js";import"./useRouteRef-DMwwZxZc.js";import"./index-uWLZnRJJ.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
  return <SearchContextProvider>
      <SearchResultList />
    </SearchContextProvider>;
}`,...n.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <SearchResultList query={query} />;
}`,...a.parameters?.docs?.source}}};c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {})
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...c.parameters?.docs?.source}}};u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, {
    query: () => new Promise<SearchResultSet>(() => {
      throw new Error();
    })
  }]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...u.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} />
    </TestApiProvider>;
}`,...m.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  return <TestApiProvider apis={[[searchApiRef, new MockSearchApi()]]}>
      <SearchResultList query={query} noResultsComponent={<ListItemText primary="No results were found" />} />
    </TestApiProvider>;
}`,...p.parameters?.docs?.source}}};l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['custom']
  });
  return <SearchResultList query={query} renderResultItem={({
    type,
    document,
    highlight,
    rank
  }) => {
    switch (type) {
      case 'custom':
        return <CustomResultListItem key={document.location} icon={<CatalogIcon />} result={document} highlight={highlight} rank={rank} />;
      default:
        return <DefaultResultListItem key={document.location} result={document} />;
    }
  }} />;
}`,...l.parameters?.docs?.source}}};d.parameters={...d.parameters,docs:{...d.parameters?.docs,source:{originalSource:`() => {
  const [query] = useState<Partial<SearchQuery>>({
    types: ['techdocs']
  });
  const plugin = createPlugin({
    id: 'plugin'
  });
  const DefaultSearchResultListItem = plugin.provide(createSearchResultListItemExtension({
    name: 'DefaultResultListItem',
    component: async () => DefaultResultListItem
  }));
  return <SearchResultList query={query}>
      <DefaultSearchResultListItem />
    </SearchResultList>;
}`,...d.parameters?.docs?.source}}};const rt=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,rt as __namedExportsOrder,tt as default};
