import{j as e,r as o,Y as h}from"./iframe-BFv1KBRp.js";import{s as y,M as S}from"./api-JIxL9MJn.js";import{c as L}from"./SearchResult-aeNOaweW.js";import{S as s}from"./SearchResultList-DRNqZtFP.js";import{S as q}from"./SearchContext-B_aYWjis.js";import{L as f}from"./ListItemText-BO6chfkQ.js";import{H as x}from"./DefaultResultListItem-DZl1-R8q.js";import{C as j}from"./icons-DRKMrRi1.js";import{w as P,c as C}from"./appWrappers-DMC-Drm9.js";import{L as w}from"./ListItem-BAqsZ4EW.js";import{L as A}from"./ListItemIcon-DoX0rGA2.js";import{c as _}from"./Plugin-t7u1OEqF.js";import{S as R}from"./Grid-DEav0Irs.js";import{L as W}from"./Link-CGSmK-g1.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DrKQtBJH.js";import"./useAsync-DcHawKR-.js";import"./useMountedState-CqY_z4Ry.js";import"./lodash-gKJT__ud.js";import"./useElementFilter-CGsaMKkG.js";import"./componentData-D5QkR9WR.js";import"./List-BT6fCg45.js";import"./ListContext-gOWPC7xb.js";import"./translation-NqHyhW4-.js";import"./EmptyState-BXH0R0YZ.js";import"./makeStyles-CPVujuya.js";import"./Progress-LZBjBfb3.js";import"./LinearProgress-BPeNvqzc.js";import"./Box-1F2-PrOu.js";import"./styled-B9BZWCfL.js";import"./ResponseErrorPanel-CE67dauw.js";import"./ErrorPanel-Us7xxcYp.js";import"./WarningPanel-XyH4e6_y.js";import"./ExpandMore-yGJQdp56.js";import"./AccordionDetails-yo8upIkX.js";import"./index-B9sM2jn7.js";import"./Collapse-8MvL4Nsc.js";import"./MarkdownContent-IdN-Fm00.js";import"./CopyTextButton-kV0gp22V.js";import"./useCopyToClipboard-BnXo7m1l.js";import"./Tooltip-DBpxHjTr.js";import"./useObjectRef-CwKriYXh.js";import"./useOverlayTriggerState-CnMZFSTY.js";import"./utils-BeXR6yW7.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./number-DO4mQ6LA.js";import"./I18nProvider-BJd2_UjS.js";import"./useFocusRing-BtxMrs4Y.js";import"./useControlledState-DyVL--oe.js";import"./useTooltipTriggerState-CDTx7dki.js";import"./animation-FJIYDZX_.js";import"./useHover-5yLYWVSb.js";import"./ButtonIcon-BojQf-NG.js";import"./Button-jGe_TcnO.js";import"./Label-BWX2huP6.js";import"./Hidden-BXeSsnUB.js";import"./useLabel-B42r5W8T.js";import"./useLabels-B7pOfBFj.js";import"./useButton-Cty3_2Fs.js";import"./usePress-DAa9TE0W.js";import"./textSelection-D8Et-JPN.js";import"./getMetaValue-wJYx8Y2w.js";import"./index-F5Z7CdUs.js";import"./Divider-DdQN_BGv.js";import"./CodeSnippet-BeH2prSl.js";import"./useApp-CKuEl0YG.js";import"./index-DhlBhLYj.js";import"./WebStorage-DmEv2PF-.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-Cw2YgptO.js";import"./useIsomorphicLayoutEffect-DL4gOODw.js";import"./BUIProvider-JHfFPaLN.js";import"./useRouteRef-B4h3GUJt.js";import"./index-Di3VzuL0.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
}`,...d.parameters?.docs?.source}}};const ot=["Default","WithQuery","Loading","WithError","WithDefaultNoResultsComponent","WithCustomNoResultsComponent","WithCustomResultItem","WithResultItemExtensions"];export{n as Default,c as Loading,p as WithCustomNoResultsComponent,l as WithCustomResultItem,m as WithDefaultNoResultsComponent,u as WithError,a as WithQuery,d as WithResultItemExtensions,ot as __namedExportsOrder,st as default};
