import{j as e,r as o,X as h}from"./iframe-DEE2ntX9.js";import{s as y,M as S}from"./api-w1nQW_15.js";import{c as L}from"./SearchResult-CJFNyZGr.js";import{S as s}from"./SearchResultList-DSRGcLP9.js";import{S as q}from"./SearchContext-B0uJGb3B.js";import{L as f}from"./ListItemText-DD2lZ_8E.js";import{H as x}from"./DefaultResultListItem-B0x-Msu1.js";import{C as j}from"./icons-CpGG-LiC.js";import{w as P,c as C}from"./appWrappers-D0r_z6Mo.js";import{L as w}from"./ListItem-Bkq2ewJL.js";import{L as A}from"./ListItemIcon-UBMmIJq_.js";import{c as _}from"./Plugin-DzkaGjX8.js";import{S as R}from"./Grid-DzYeqkKw.js";import{L as W}from"./Link-DZoXW6bk.js";import"./preload-helper-PPVm8Dsz.js";import"./useAnalytics-DG-d0FU2.js";import"./useAsync-BR86jiHV.js";import"./useMountedState-DvW0VLFc.js";import"./lodash-D-NQFeE8.js";import"./useElementFilter-BNbFJ9pG.js";import"./componentData-DoGdBIf0.js";import"./List-BAO2IlFS.js";import"./ListContext-ppFDCuFR.js";import"./translation-B70GsK0l.js";import"./EmptyState-DLbNT2w3.js";import"./makeStyles-CdyX-W-o.js";import"./Progress-4ahuDTvZ.js";import"./LinearProgress-B5g98ISq.js";import"./Box-oy3uXA8J.js";import"./styled-DxyUEIWH.js";import"./ResponseErrorPanel-CwlADGzg.js";import"./ErrorPanel-MV2Z7t7r.js";import"./WarningPanel-YxdUX2HS.js";import"./ExpandMore-7mwIi6Gp.js";import"./AccordionDetails-DMtN95pJ.js";import"./index-B9sM2jn7.js";import"./Collapse-BnyZYSUq.js";import"./MarkdownContent-CEY0zkCf.js";import"./CopyTextButton-CumgiD3J.js";import"./useCopyToClipboard-CgJ2iNQo.js";import"./Tooltip-aamtZTMx.js";import"./useObjectRef-DuWtVpWa.js";import"./useOverlayTriggerState-CNh_40gw.js";import"./utils-B1B27vMU.js";import"./useFocusRing-nhQpDwi9.js";import"./number-k-X4nBqu.js";import"./I18nProvider-i9_XOPpi.js";import"./useControlledState--PPa3adX.js";import"./useTooltipTriggerState-DmhS9Kww.js";import"./animation-BDfcdPPX.js";import"./useHover-BKxoqtDF.js";import"./ButtonIcon-czjx82sE.js";import"./Button-1-ZPT8s_.js";import"./Label-BKfkKIGK.js";import"./Hidden-B-8ILQrm.js";import"./useLabel-bP1Bvbai.js";import"./useLabels-DSIwTtOS.js";import"./useButton-Bt-6yObf.js";import"./usePress-C0d3RHq4.js";import"./textSelection-PLqaCGUS.js";import"./getMetaValue-DAjHZOEB.js";import"./index-LfhxIpwK.js";import"./Divider-d9wnwYk4.js";import"./CodeSnippet-D7WXlQmJ.js";import"./useApp-DgTx3qTy.js";import"./index-BR6knnln.js";import"./WebStorage-COWafxLN.js";import"./isSymbol-DYihM2bc.js";import"./isObject--vsEa_js.js";import"./toString-jlmj72dF.js";import"./useObservable-B-759oDQ.js";import"./useIsomorphicLayoutEffect-LmQHX0Mi.js";import"./BUIProvider-DFVCXCrR.js";import"./useRouteRef-CsWqIJ8e.js";import"./index-DgUwyWk_.js";const v=C({id:"storybook.search.results.list.route"}),N=new S({results:[{type:"techdocs",document:{location:"search/search-result1",title:"Search Result 1",text:"Some text from the search result 1"}},{type:"custom",document:{location:"search/search-result2",title:"Search Result 2",text:"Some text from the search result 2"}}]}),tt={title:"Plugins/Search/SearchResultList",component:s,decorators:[t=>P(e.jsx(h,{apis:[[y,N]],children:e.jsx(R,{container:!0,direction:"row",children:e.jsx(R,{item:!0,xs:12,children:e.jsx(t,{})})})}),{mountedRoutes:{"/":v}})],tags:["!manifest"]},n=()=>e.jsx(q,{children:e.jsx(s,{})}),a=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(s,{query:t})},c=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{})}]],children:e.jsx(s,{query:t})})},u=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,{query:()=>new Promise(()=>{throw new Error})}]],children:e.jsx(s,{query:t})})},m=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t})})},p=()=>{const[t]=o.useState({types:["techdocs"]});return e.jsx(h,{apis:[[y,new S]],children:e.jsx(s,{query:t,noResultsComponent:e.jsx(f,{primary:"No results were found"})})})},D=t=>{const{icon:i,result:r}=t;return e.jsx(W,{to:r.location,children:e.jsxs(w,{alignItems:"flex-start",divider:!0,children:[i&&e.jsx(A,{children:i}),e.jsx(f,{primary:r.title,primaryTypographyProps:{variant:"h6"},secondary:r.text})]})})},l=()=>{const[t]=o.useState({types:["custom"]});return e.jsx(s,{query:t,renderResultItem:({type:i,document:r,highlight:g,rank:I})=>i==="custom"?e.jsx(D,{icon:e.jsx(j,{}),result:r,highlight:g,rank:I},r.location):e.jsx(x,{result:r},r.location)})},d=()=>{const[t]=o.useState({types:["techdocs"]}),r=_({id:"plugin"}).provide(L({name:"DefaultResultListItem",component:async()=>x}));return e.jsx(s,{query:t,children:e.jsx(r,{})})};n.__docgenInfo={description:"",methods:[],displayName:"Default"};a.__docgenInfo={description:"",methods:[],displayName:"WithQuery"};c.__docgenInfo={description:"",methods:[],displayName:"Loading"};u.__docgenInfo={description:"",methods:[],displayName:"WithError"};m.__docgenInfo={description:"",methods:[],displayName:"WithDefaultNoResultsComponent"};p.__docgenInfo={description:"",methods:[],displayName:"WithCustomNoResultsComponent"};l.__docgenInfo={description:"",methods:[],displayName:"WithCustomResultItem"};d.__docgenInfo={description:"",methods:[],displayName:"WithResultItemExtensions"};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => {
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
