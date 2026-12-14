import{j as e,r as o,X as h}from"./iframe-CTv_ThWl.js";import{s as y,M as S}from"./api-DZ__Nxb5.js";import{c as L}from"./SearchResult-ByVnVbC7.js";import{S as s}from"./SearchResultList-DcRE7m2V.js";import{S as q}from"./SearchContext-BkHZg7zk.js";import{L as f}from"./ListItemText-BrAM3xF6.js";import{H as x}from"./DefaultResultListItem-BuAmvj9t.js";import{C as j}from"./icons-DleUkRCl.js";import{w as P,c as C}from"./appWrappers-DMaeGdkE.js";import{L as w}from"./ListItem-iTqZV_Bz.js";import{L as A}from"./ListItemIcon-DUcSw9Rv.js";import{c as _}from"./Plugin-ohTWnn8p.js";import{S as R}from"./Grid-BDADJcHC.js";import{L as W}from"./Link-DPoQWp8b.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DamcfwoQ.js";import"./useAsync-CNuI32Re.js";import"./useMountedState-Dvq4kyu9.js";import"./lodash-C9IH0Co_.js";import"./useElementFilter-B6XtMC3F.js";import"./componentData-Bdo7AR7o.js";import"./List-BmlWNRA2.js";import"./ListContext-Sjyifkji.js";import"./translation-C5Rj55pn.js";import"./EmptyState-DkVynkQ3.js";import"./makeStyles-DzG88Ucq.js";import"./Progress-chX-252j.js";import"./LinearProgress-YVwfwKl4.js";import"./Box-BEmMSWtu.js";import"./styled-DIqKfoe5.js";import"./ResponseErrorPanel-BfxW5dY1.js";import"./ErrorPanel-BjhlPbxu.js";import"./WarningPanel-CsHeGbJ-.js";import"./ExpandMore-CVY-ohjp.js";import"./AccordionDetails-CYTOEoQv.js";import"./index-B9sM2jn7.js";import"./Collapse-Ow-2dySQ.js";import"./MarkdownContent-DqGIeG7x.js";import"./CopyTextButton-DZuRz5uo.js";import"./useCopyToClipboard-Cs51jKAf.js";import"./Tooltip-8fuxmkcI.js";import"./useObjectRef-BqhUOl2T.js";import"./useOverlayTriggerState-DVLGRdsO.js";import"./utils-DFtPqwza.js";import"./useFocusRing-x6gNxpEG.js";import"./number-KVwPX_L5.js";import"./I18nProvider-DHc0m-Xj.js";import"./useControlledState-CkN4iPZj.js";import"./useTooltipTriggerState-CBG7DxfX.js";import"./animation-Cdojz8Xp.js";import"./useHover-CIyqVL-0.js";import"./ButtonIcon-B2FTMp-N.js";import"./Button-CIkDFgRD.js";import"./Label-S_keZ4tA.js";import"./Hidden-BbcvXWe8.js";import"./useLabel-CB8v1dV4.js";import"./useLabels-BF7nFqCN.js";import"./useButton-D5FbBPqB.js";import"./usePress-KH4SPP2C.js";import"./textSelection-C-XN40PG.js";import"./getMetaValue-BQS3TXIf.js";import"./index-B4BWNHky.js";import"./Divider-DIaAFL32.js";import"./CodeSnippet-D6ysBVaP.js";import"./useApp-CbsNAgy-.js";import"./index-DeQzmwkl.js";import"./WebStorage-BdlO-KSp.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-Bx4bEZqk.js";import"./useIsomorphicLayoutEffect-BbcbqWKt.js";import"./BUIProvider-DhPMx5Vu.js";import"./useRouteRef-p_q533uG.js";import"./index-Dh_ZEezr.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
