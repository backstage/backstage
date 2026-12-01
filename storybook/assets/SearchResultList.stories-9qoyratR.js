import{j as e,r as o,X as h}from"./iframe-DTfmXPpm.js";import{s as y,M as S}from"./api-CCoSV3-2.js";import{c as L}from"./SearchResult-DoRSFuRQ.js";import{S as s}from"./SearchResultList-DA0LJtV9.js";import{S as q}from"./SearchContext-CK3Qzpzy.js";import{L as f}from"./ListItemText-CebG7-Hw.js";import{H as x}from"./DefaultResultListItem-NLNToRW8.js";import{C as j}from"./icons-BQKiXFBF.js";import{w as P,c as C}from"./appWrappers-Dzk8qF8q.js";import{L as w}from"./ListItem-2FKgHT5h.js";import{L as A}from"./ListItemIcon-BQT4Wy6W.js";import{c as _}from"./Plugin-CDMN9p0m.js";import{S as R}from"./Grid-D-QvY8qv.js";import{L as W}from"./Link-DmZQSPZ1.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-BCgTPWba.js";import"./useAsync-B8prgGyX.js";import"./useMountedState-CBVKaezA.js";import"./lodash-BmYBWLz6.js";import"./useElementFilter-AEfWpwy8.js";import"./componentData-BEday16-.js";import"./List-BEtE5Qbz.js";import"./ListContext-CdqXco6W.js";import"./translation-BzJqGn-I.js";import"./EmptyState-DcOfCVoa.js";import"./makeStyles-ClrtBeWW.js";import"./Progress-CQgNcHKA.js";import"./LinearProgress-1-r0FTRH.js";import"./Box-DMmENevo.js";import"./styled-Bhj8tEPj.js";import"./ResponseErrorPanel-jgGYRyrF.js";import"./ErrorPanel-D1Mj0e0C.js";import"./WarningPanel-mhkknjqx.js";import"./ExpandMore-v2WDhdUp.js";import"./AccordionDetails-C0t9ogqm.js";import"./index-B9sM2jn7.js";import"./Collapse-CVMfeoVM.js";import"./MarkdownContent-BaOsgBL7.js";import"./CopyTextButton-kPMQYyEB.js";import"./useCopyToClipboard-Cw-SpErC.js";import"./Tooltip-CWCFpClW.js";import"./useObjectRef-C4luBamB.js";import"./useOverlayTriggerState-D9XJyLBk.js";import"./utils-ffgtD381.js";import"./useFocusRing-BqxCzbta.js";import"./number-Daa5p_0D.js";import"./I18nProvider-Dpo33l_S.js";import"./useControlledState-CiVZQlR1.js";import"./useTooltipTriggerState-BHR2tkoJ.js";import"./animation-DVsKMEMG.js";import"./useHover-CmNWdnhZ.js";import"./ButtonIcon-CIMyA1sd.js";import"./Button-DIU8pWep.js";import"./Label-CF2RclEx.js";import"./Hidden-DV_HhHJ5.js";import"./useLabel-blSSjmpE.js";import"./useLabels-CLbCeLtg.js";import"./useButton-Ci7XcQl-.js";import"./usePress-xQ_wp1hb.js";import"./textSelection-CJTxHTTn.js";import"./getMetaValue-D50k4V05.js";import"./index-CyW16PuP.js";import"./Divider-BmeqNYp5.js";import"./CodeSnippet-BRzKRvXc.js";import"./useApp-BWK1BRpO.js";import"./index-CYLBq16X.js";import"./WebStorage-DtvLRzdQ.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-BkZ169uU.js";import"./useIsomorphicLayoutEffect-DC-Ux8Jw.js";import"./BUIProvider-CmuyUARH.js";import"./useRouteRef-B47hVfxe.js";import"./index-Epv78v90.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
