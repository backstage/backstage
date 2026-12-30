import{j as e,r as o,Z as h}from"./iframe-C4wVI7WI.js";import{s as y,M as S}from"./api-DS4dQLWm.js";import{c as L}from"./SearchResult-DYNIJ4Cg.js";import{S as s}from"./SearchResultList-DeW7m0nS.js";import{S as q}from"./SearchContext-DuouStvs.js";import{L as f}from"./ListItemText-DaJbmZef.js";import{H as x}from"./DefaultResultListItem-B_o3ar5D.js";import{C as j}from"./icons-BytY6ty4.js";import{w as P,c as C}from"./appWrappers-BIzs4qri.js";import{L as w}from"./ListItem-D9KNCdYQ.js";import{L as A}from"./ListItemIcon-D25-KUNa.js";import{c as _}from"./Plugin-BsM1PRIT.js";import{S as R}from"./Grid-B1iFVq5z.js";import{L as W}from"./Link-XnWH8fCc.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-B03YpC9o.js";import"./useAsync-By6Dd0Eu.js";import"./useMountedState-BUMTQDvD.js";import"./lodash-CigJWeEn.js";import"./useElementFilter-CRJsoY9Y.js";import"./componentData-CcMd-8t3.js";import"./List-Bz1vPQHx.js";import"./ListContext-tfaB7FmM.js";import"./translation-B_4JPycP.js";import"./EmptyState-DLiLfQh-.js";import"./makeStyles-iMECJnm3.js";import"./Progress-DvnM34NY.js";import"./LinearProgress-B7TrPDhK.js";import"./Box-BPvSxl3Z.js";import"./styled-BBmScHmt.js";import"./ResponseErrorPanel-DsoRcNR9.js";import"./ErrorPanel-DSc_kCGJ.js";import"./WarningPanel-DQ6DFDv2.js";import"./ExpandMore-qupHDX_r.js";import"./AccordionDetails-BfAd8j2v.js";import"./index-B9sM2jn7.js";import"./Collapse-D9xp4bdC.js";import"./MarkdownContent-PotfRY7_.js";import"./CopyTextButton-C3JPyEkh.js";import"./useCopyToClipboard-BXKcxLp0.js";import"./Tooltip-D4ToefRZ.js";import"./useObjectRef-uwqfHyYc.js";import"./useOverlayTriggerState-5-7jNnAA.js";import"./utils-ewblzD25.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./number-CgCjwInV.js";import"./I18nProvider-CFzOFQI9.js";import"./useFocusRing-DMYPntq8.js";import"./useControlledState-CYDoXxhW.js";import"./useTooltipTriggerState-DfKSR75U.js";import"./animation-Dh_QJ25h.js";import"./useHover-o6TVWPXr.js";import"./ButtonIcon-D89gsOXv.js";import"./Button-TT-I6jga.js";import"./Label-o5WVDWpp.js";import"./Hidden-bWly5PMe.js";import"./useLabel-DmJkFqqm.js";import"./useLabels-CwIOiY75.js";import"./useButton-BjcXbmug.js";import"./usePress-DMTKYoWY.js";import"./textSelection-pahAuIJv.js";import"./getMetaValue-kpcALUvU.js";import"./index-DNYkB6fS.js";import"./Divider-BrG9WnUT.js";import"./CodeSnippet-BE5tEVNC.js";import"./useApp-Cj29DGJo.js";import"./index-B1HG6wYE.js";import"./WebStorage-kDOpgwYf.js";import"./isSymbol-KAsRF8ee.js";import"./isObject--vsEa_js.js";import"./toString-sUMc-blK.js";import"./useObservable-DtX0Hyh2.js";import"./useIsomorphicLayoutEffect-Dn8OMkAV.js";import"./BUIProvider-DY-wFgik.js";import"./useRouteRef-CjJZaHrk.js";import"./index-NkY_ynQ8.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),st={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
